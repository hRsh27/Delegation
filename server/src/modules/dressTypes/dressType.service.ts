import { and, asc, eq, inArray, isNotNull, isNull, ne, or, sql } from "drizzle-orm"
import { createId } from "@paralleldrive/cuid2"
import { db } from "../../config/db.js"
import { dressTypes, occupations, stores, users } from "../../db/schema/core.js"
import { checklistDefinitionItemAuditUsers, checklistDefinitionItems, checklistDefinitions, checklistDefinitionStores } from "../../db/schema/checklistDefinition.js"
import { AppError } from "../../utils/AppError.js"
import { loadPeopleByOccupation, peopleToCheck } from "../../jobs/auditPeople.js"
import { auditService } from "../audit/audit.service.js"
import { dressTypeOverview, type DressPerson, type UniformQuestion } from "./dressTypeOverview.js"
import type { CreateDressTypeInput, UpdateDressTypeInput } from "./dressType.validation.js"

const DUPLICATE_MESSAGE = "A dress type with that name already exists."

const isDuplicateError = (err: unknown) => {
    const e = err as { code?: string; cause?: { code?: string } } | null
    return e?.code === "ER_DUP_ENTRY" || e?.cause?.code === "ER_DUP_ENTRY"
}

const assertNameFree = async (name: string, exceptId?: string) => {
    const sameName = sql`lower(${dressTypes.name}) = ${name.toLowerCase()}`
    const [existing] = await db.select({ id: dressTypes.id }).from(dressTypes)
        .where(exceptId ? and(sameName, ne(dressTypes.id, exceptId)) : sameName).limit(1)
    if (existing) throw AppError.conflict(DUPLICATE_MESSAGE)
}

const toPublic = (row: typeof dressTypes.$inferSelect, peopleCount: number, auditQuestionCount: number) => ({
    id: row.id,
    name: row.name,
    gender: row.gender ?? null,
    isActive: row.isActive,
    peopleCount,
    auditQuestionCount,
})

const countPeople = async (id: string) => {
    const [row] = await db.select({ n: sql<number>`count(*)` }).from(users).where(and(eq(users.dressTypeId, id), eq(users.isActive, true)))
    return Number(row?.n ?? 0)
}

const auditQuestionCounts = async (): Promise<Map<string, number>> => {
    const rows = await db.select({ byType: checklistDefinitionItems.accessoriesByType })
        .from(checklistDefinitionItems)
        .innerJoin(checklistDefinitions, eq(checklistDefinitions.id, checklistDefinitionItems.definitionId))
        .where(and(
            isNull(checklistDefinitions.deletedAt),
            sql`${checklistDefinitionItems.accessoriesByType} IS NOT NULL AND JSON_LENGTH(${checklistDefinitionItems.accessoriesByType}) > 0`,
        ))
    const counts = new Map<string, number>()
    for (const { byType } of rows) {
        for (const [typeId, list] of Object.entries(byType ?? {})) {
            if (Array.isArray(list) && list.length > 0) counts.set(typeId, (counts.get(typeId) ?? 0) + 1)
        }
    }
    return counts
}

const groupValues = <T, V>(rows: readonly T[], key: (row: T) => string, value: (row: T) => V): Map<string, V[]> => {
    const groups = new Map<string, V[]>()
    for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), value(row)])
    return groups
}

/** Every live team check, with who it checks today: the people picked by name and those with its occupations. */
const loadTeamChecks = async () => {
    const [rows, storeLinks, picked] = await Promise.all([
        db.select({
            id: checklistDefinitionItems.id,
            label: checklistDefinitionItems.label,
            items: checklistDefinitionItems.accessories,
            itemsByType: checklistDefinitionItems.accessoriesByType,
            occupations: checklistDefinitionItems.auditOccupations,
            definitionId: checklistDefinitions.id,
            name: checklistDefinitions.name,
            isActive: checklistDefinitions.isActive,
            scoringMode: checklistDefinitions.scoringMode,
        }).from(checklistDefinitionItems)
            .innerJoin(checklistDefinitions, eq(checklistDefinitions.id, checklistDefinitionItems.definitionId))
            .where(and(isNull(checklistDefinitions.deletedAt), eq(checklistDefinitionItems.itemType, "AUDIT")))
            .orderBy(asc(checklistDefinitions.createdAt), asc(checklistDefinitionItems.order)),
        db.select({ definitionId: checklistDefinitionStores.definitionId, storeId: checklistDefinitionStores.storeId }).from(checklistDefinitionStores)
            .innerJoin(checklistDefinitions, and(eq(checklistDefinitions.id, checklistDefinitionStores.definitionId), isNull(checklistDefinitions.deletedAt))),
        db.select({ itemId: checklistDefinitionItemAuditUsers.itemId, id: users.id, storeId: users.storeId }).from(checklistDefinitionItemAuditUsers)
            .innerJoin(users, and(eq(users.id, checklistDefinitionItemAuditUsers.userId), eq(users.isActive, true))),
    ])
    const storesOf = groupValues(storeLinks, (l) => l.definitionId, (l) => l.storeId)
    const pickedFor = groupValues(picked, (p) => p.itemId, ({ id, storeId }) => ({ id, storeId }))
    const byOccupation = await loadPeopleByOccupation(
        [...new Set(rows.filter((r) => r.occupations?.length).flatMap((r) => storesOf.get(r.definitionId) ?? []))],
        [...new Set(rows.flatMap((r) => r.occupations ?? []))],
    )
    return rows.map((row) => ({
        ...row,
        personIds: peopleToCheck(pickedFor.get(row.id) ?? [], row.occupations, byOccupation, storesOf.get(row.definitionId) ?? []).map((p) => p.id),
    }))
}

export const dressTypeService = {
    /** The Dress Types page: types added by hand together with the lists the uniform audits already have. */
    async overview() {
        const [types, checks] = await Promise.all([dressTypeService.list(), loadTeamChecks()])
        const personIds = [...new Set(checks.flatMap((c) => c.personIds))]
        const rows = await db.select({
            id: users.id, firstName: users.firstName, lastName: users.lastName, gender: users.gender, dressTypeId: users.dressTypeId,
            occupation: occupations.name, store: stores.name,
        }).from(users)
            .leftJoin(occupations, eq(occupations.id, users.occupationId))
            .leftJoin(stores, eq(stores.id, users.storeId))
            .where(and(eq(users.isActive, true), or(isNotNull(users.dressTypeId), personIds.length ? inArray(users.id, personIds) : undefined)))
        const people = new Map(rows.map(({ id, firstName, lastName, gender, occupation, store }): [string, DressPerson] =>
            [id, { id, name: `${firstName} ${lastName ?? ""}`.trim(), gender, occupation, store }]))
        const holders = groupValues(rows.filter((r) => r.dressTypeId), (r) => r.dressTypeId!, (r) => people.get(r.id)!)
        return dressTypeOverview(types, holders, checks.map((check): UniformQuestion => ({
            label: check.label,
            items: check.items ?? [],
            itemsByType: check.itemsByType ?? {},
            people: check.personIds.flatMap((id) => people.get(id) ?? []),
            audit: { id: check.definitionId, name: check.name, isActive: check.isActive },
            isUniformList: check.scoringMode === "POINTS",
        })))
    },

    async list() {
        const [rows, counts, questionCounts] = await Promise.all([
            db.select().from(dressTypes).orderBy(asc(dressTypes.name)),
            db.select({ id: users.dressTypeId, n: sql<number>`count(*)` }).from(users)
                .where(and(sql`${users.dressTypeId} is not null`, eq(users.isActive, true))).groupBy(users.dressTypeId),
            auditQuestionCounts(),
        ])
        const byType = new Map(counts.map((c) => [c.id, Number(c.n)]))
        return rows.map((r) => toPublic(r, byType.get(r.id) ?? 0, questionCounts.get(r.id) ?? 0))
    },

    async create(input: CreateDressTypeInput, actorId: string) {
        const name = input.name.trim()
        await assertNameFree(name)
        const id = createId()
        try {
            await db.insert(dressTypes).values({ id, name, gender: input.gender ?? null })
        } catch (err) {
            if (isDuplicateError(err)) throw AppError.conflict(DUPLICATE_MESSAGE)
            throw err
        }
        const [row] = await db.select().from(dressTypes).where(eq(dressTypes.id, id)).limit(1)
        if (!row) throw AppError.notFound("Dress type not found")
        const created = toPublic(row, 0, 0)
        await auditService.record({ entityType: "DressType", entityId: id, action: "CREATE", actorId, after: created })
        return created
    },

    async update(id: string, input: UpdateDressTypeInput, actorId: string) {
        const [before] = await db.select().from(dressTypes).where(eq(dressTypes.id, id)).limit(1)
        if (!before) throw AppError.notFound("Dress type not found")
        const name = input.name?.trim()
        if (name !== undefined && name.toLowerCase() !== before.name.toLowerCase()) await assertNameFree(name, id)

        const set: Partial<typeof dressTypes.$inferInsert> = { updatedAt: new Date() }
        if (name !== undefined) set.name = name
        if (input.gender !== undefined) set.gender = input.gender
        if (input.isActive !== undefined) set.isActive = input.isActive
        try {
            await db.update(dressTypes).set(set).where(eq(dressTypes.id, id))
        } catch (err) {
            if (isDuplicateError(err)) throw AppError.conflict(DUPLICATE_MESSAGE)
            throw err
        }
        const [row] = await db.select().from(dressTypes).where(eq(dressTypes.id, id)).limit(1)
        if (!row) throw AppError.notFound("Dress type not found")
        const [peopleCount, questionCounts] = await Promise.all([countPeople(id), auditQuestionCounts()])
        const questionCount = questionCounts.get(id) ?? 0
        const updated = toPublic(row, peopleCount, questionCount)
        await auditService.record({ entityType: "DressType", entityId: id, action: "UPDATE", actorId, before: toPublic(before, peopleCount, questionCount), after: updated })
        return updated
    },

    async remove(id: string, actorId: string) {
        const [before] = await db.select().from(dressTypes).where(eq(dressTypes.id, id)).limit(1)
        if (!before) throw AppError.notFound("Dress type not found")
        const peopleCount = await countPeople(id)
        if (peopleCount > 0) {
            const who = peopleCount === 1 ? "1 person is" : `${peopleCount} people are`
            throw AppError.conflict(`${who} still set to ${before.name}. Change them first, or turn it off instead.`)
        }
        const questionCount = (await auditQuestionCounts()).get(id) ?? 0
        await db.delete(dressTypes).where(eq(dressTypes.id, id))
        await auditService.record({ entityType: "DressType", entityId: id, action: "DELETE", actorId, before: toPublic(before, peopleCount, questionCount) })
    },
}
