import { randomBytes } from "node:crypto"
import { inArray } from "drizzle-orm"
import { z } from "zod"
import { db } from "../../config/db.js"
import { departments, stores, users } from "../../db/schema/core.js"
import { AppError } from "../../utils/AppError.js"
import { groupBy } from "../../utils/groupBy.js"
import { mapLimit } from "../../utils/mapLimit.js"
import { passwordOtpService } from "../../middleware/auth/passwordOtp.service.js"
import { userService } from "./user.service.js"
import { occupationName } from "../departments/department.validation.js"
import { setOccupations } from "./occupationChange.js"
import { objectId } from "../../utils/index.js"
import { emailSchema, employeeIdSchema, passwordSchema } from "./user.validation.js"
import { GENDERS } from "../../db/schema/core.js"
import { IMPORT_ROLES, USER_IMPORT_MAX_ROWS, readUserFile, type OrgLookup, type UserImportPreview } from "./userImport.js"

const PARALLEL = 3

export const importUsersSchema = z.object({
    sendSetupCode: z.boolean().optional(),
    /** One temporary password for everyone in the file. Left out, each person gets their own random one. */
    password: passwordSchema.optional(),
    users: z.array(z.object({
        rowIndex: z.number().int().min(1),
        email: emailSchema,
        firstName: z.string().trim().min(1).max(191),
        lastName: z.string().trim().max(191).nullable().optional(),
        role: z.enum(IMPORT_ROLES),
        departmentId: z.string().min(1).max(191).nullable().optional(),
        storeId: z.string().min(1).max(191).nullable().optional(),
        phone: z.string().max(40).nullable().optional(),
        gender: z.enum(GENDERS).nullable().optional(),
        occupation: occupationName.nullable().optional(),
        employeeId: employeeIdSchema.nullable().optional(),
    }).refine((u) => !u.occupation || !!u.departmentId, { message: "Someone with a designation needs a department", path: ["departmentId"] })).max(USER_IMPORT_MAX_ROWS),
    /** People of the file who are in the app already: they get their designation and employee ID, and a department only if they have none. */
    updates: z.array(z.object({
        rowIndex: z.number().int().min(1),
        id: objectId,
        occupation: occupationName.nullable().optional(),
        employeeId: employeeIdSchema.nullable().optional(),
        departmentId: objectId.nullable().optional(),
    }).refine((u) => !!u.occupation || !!u.employeeId, { message: "Nothing to change for this person" })).max(USER_IMPORT_MAX_ROWS).default([]),
}).refine((v) => v.users.length + v.updates.length > 0, { message: "Choose at least one person" })
    .refine((v) => new Set(v.updates.map((u) => u.id)).size === v.updates.length, { message: "Each person can be changed only once" })

export type ImportUsersInput = z.infer<typeof importUsersSchema>

export type ImportUsersResult = {
    created: number
    setupCodesSent: number
    /** People added, but whose designation could not be saved. */
    withoutOccupation: number
    /** People already in the app who got everything they were meant to. */
    updated: number
    failed: { rowIndex: number; email: string; reason: string }[]
}

const tempPassword = () => `${randomBytes(9).toString("base64url")}Aa1`

const loadLookup = async (): Promise<OrgLookup> => {
    const [deptRows, storeRows, emailRows] = await Promise.all([
        db.select({ id: departments.id, name: departments.name, shortName: departments.shortName, storeId: departments.storeId }).from(departments),
        db.select({ id: stores.id, name: stores.name }).from(stores),
        db.select({ email: users.email }).from(users),
    ])
    return { departments: deptRows, stores: storeRows, existingEmails: new Set(emailRows.map((r) => r.email.toLowerCase())) }
}

type Update = ImportUsersInput["updates"][number]

const reasonOf = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

/**
 * Gives people already in the app their employee ID, and puts those without a department in the one chosen for them.
 * Whoever could not be changed is reported with the reason, and the rest carry on.
 */
const prepareUpdates = async (updates: readonly Update[], actor: { id: string; role: string }) => {
    const failed = new Map<string, string>()
    if (!updates.length) return { failed, emails: new Map<string, string>() }
    const rows = new Map((await db.select({ id: users.id, email: users.email, departmentId: users.departmentId }).from(users)
        .where(inArray(users.id, updates.map((u) => u.id)))).map((r) => [r.id, r]))
    for (const { id } of updates) if (!rows.has(id)) failed.set(id, "This person is no longer in the app")

    await mapLimit(updates.filter((u) => u.employeeId && rows.has(u.id)), PARALLEL, async ({ id, employeeId }) => {
        try {
            await userService.update(id, { employeeId: employeeId! }, actor.id, actor.role)
        } catch (err) {
            failed.set(id, reasonOf(err, "Could not set the employee ID"))
        }
    })

    const unplaced = updates.filter((u) => u.occupation && rows.has(u.id) && !rows.get(u.id)!.departmentId)
    for (const { id } of unplaced.filter((u) => !u.departmentId)) failed.set(id, "Give them a department first")
    for (const [departmentId, people] of groupBy(unplaced.filter((u) => u.departmentId), (u) => u.departmentId!)) {
        const ids = people.map((p) => p.id)
        try {
            await userService.bulkUpdate({ ids, departmentId }, actor.id)
        } catch (err) {
            for (const id of ids) failed.set(id, reasonOf(err, "Could not set the department"))
        }
    }
    return { failed, emails: new Map([...rows.values()].map((r) => [r.id, r.email])) }
}

export const userImportService = {
    async preview(buffer: Buffer, mimetype: string): Promise<UserImportPreview & { departments: string[]; stores: string[] }> {
        const lookup = await loadLookup()
        const preview = await readUserFile(buffer, mimetype, lookup)
        return { ...preview, departments: lookup.departments.map((d) => d.name), stores: lookup.stores.map((s) => s.name) }
    },

    async importMany(input: ImportUsersInput, actor: { id: string; role: string }): Promise<ImportUsersResult> {
        const emails = input.users.map((u) => u.email)
        if (new Set(emails).size !== emails.length) throw AppError.badRequest("Some emails appear more than once. Fix the file and try again.")

        const failed: ImportUsersResult["failed"] = []
        let created = 0
        let setupCodesSent = 0
        const toSet: { rowIndex: number; id: string; occupation: string }[] = []

        await mapLimit(input.users, PARALLEL, async (row) => {
            try {
                const user = await userService.create({
                    email: row.email,
                    password: input.password ?? tempPassword(),
                    firstName: row.firstName,
                    lastName: row.lastName ?? null,
                    role: row.role,
                    departmentId: row.departmentId ?? undefined,
                    storeId: row.storeId ?? undefined,
                    gender: row.gender ?? undefined,
                    phone: row.phone ? row.phone : undefined,
                    employeeId: row.employeeId ?? undefined,
                } as Parameters<typeof userService.create>[0], actor.id)
                created++
                if (row.occupation) toSet.push({ rowIndex: row.rowIndex, id: user.id, occupation: row.occupation })
                if (input.sendSetupCode) {
                    try {
                        await passwordOtpService.sendSetupCode(user.id, actor.id)
                        setupCodesSent++
                    } catch (err) {
                        console.error("[users] Setup code failed during import:", err)
                    }
                }
            } catch (err) {
                failed.push({ rowIndex: row.rowIndex, email: row.email, reason: reasonOf(err, "Could not add this person") })
            }
        })

        const { failed: notChanged, emails: emailOf } = await prepareUpdates(input.updates, actor)
        const designated = input.updates.flatMap(({ id, occupation }) => (occupation && !notChanged.has(id) ? [{ id, occupation }] : []))
        let withoutOccupation = 0
        if (toSet.length || designated.length) {
            // In one go, so today's audits are refreshed once and not for every person. In file order, so the first spelling of a name is the one kept.
            toSet.sort((a, b) => a.rowIndex - b.rowIndex)
            try {
                await setOccupations({ people: [...toSet.map(({ id, occupation }) => ({ id, occupation })), ...designated] }, actor)
            } catch (err) {
                withoutOccupation = toSet.length
                for (const { id } of designated) notChanged.set(id, "Could not save the designation")
                console.error("[users] Designations failed during import:", err)
            }
        }
        for (const { id, rowIndex } of input.updates) {
            const reason = notChanged.get(id)
            if (reason) failed.push({ rowIndex, email: emailOf.get(id) ?? "", reason })
        }

        failed.sort((a, b) => a.rowIndex - b.rowIndex)
        return { created, setupCodesSent, withoutOccupation, updated: input.updates.length - notChanged.size, failed }
    },
}
