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
import { emailSchema, passwordSchema } from "./user.validation.js"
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
    }).refine((u) => !u.occupation || !!u.departmentId, { message: "Someone with a designation needs a department", path: ["departmentId"] })).max(USER_IMPORT_MAX_ROWS),
    /** People of the file who are in the app already: they only get their designation, and a department if they have none. */
    designations: z.array(z.object({
        id: objectId,
        occupation: occupationName,
        departmentId: objectId.nullable().optional(),
    })).max(USER_IMPORT_MAX_ROWS).default([]),
}).refine((v) => v.users.length + v.designations.length > 0, { message: "Choose at least one person" })
    .refine((v) => new Set(v.designations.map((d) => d.id)).size === v.designations.length, { message: "Each person can have only one designation" })

export type ImportUsersInput = z.infer<typeof importUsersSchema>

export type ImportUsersResult = {
    created: number
    setupCodesSent: number
    /** People added, but whose designation could not be saved. */
    withoutOccupation: number
    /** People already in the app who got their designation, and those who could not. */
    updated: number
    notUpdated: number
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

type Designation = ImportUsersInput["designations"][number]

/** Puts those without a department in the one chosen for them, and returns everyone who can now be given a designation. */
const placeExisting = async (designations: readonly Designation[], actorId: string): Promise<{ id: string; occupation: string }[]> => {
    if (!designations.length) return []
    const rows = await db.select({ id: users.id, departmentId: users.departmentId }).from(users).where(inArray(users.id, designations.map((d) => d.id)))
    const placed = new Set(rows.filter((r) => r.departmentId).map((r) => r.id))
    const unplaced = new Set(rows.filter((r) => !r.departmentId).map((r) => r.id))
    const moves = groupBy(designations.filter((d) => d.departmentId && unplaced.has(d.id)), (d) => d.departmentId!)
    for (const [departmentId, people] of moves) {
        const ids = people.map((p) => p.id)
        try {
            await userService.bulkUpdate({ ids, departmentId }, actorId)
            for (const id of ids) placed.add(id)
        } catch (err) {
            console.error("[users] Department could not be set during import:", err)
        }
    }
    return designations.filter((d) => placed.has(d.id)).map(({ id, occupation }) => ({ id, occupation }))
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
                failed.push({ rowIndex: row.rowIndex, email: row.email, reason: err instanceof Error ? err.message : "Could not add this person" })
            }
        })

        const existing = await placeExisting(input.designations, actor.id)
        let updated = 0
        let withoutOccupation = 0
        if (toSet.length || existing.length) {
            // In one go, so today's audits are refreshed once and not for every person. In file order, so the first spelling of a name is the one kept.
            toSet.sort((a, b) => a.rowIndex - b.rowIndex)
            try {
                await setOccupations({ people: [...toSet.map(({ id, occupation }) => ({ id, occupation })), ...existing] }, actor)
                updated = existing.length
            } catch (err) {
                withoutOccupation = toSet.length
                console.error("[users] Designations failed during import:", err)
            }
        }

        failed.sort((a, b) => a.rowIndex - b.rowIndex)
        return { created, setupCodesSent, withoutOccupation, updated, notUpdated: input.designations.length - updated, failed }
    },
}
