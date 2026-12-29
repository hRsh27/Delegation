import { and, asc, eq, isNull } from "drizzle-orm"
import { db } from "../../config/db.js"
import { users } from "../../db/schema/core.js"
import { checklistDefinitionItemAuditUsers, checklistDefinitionItems, checklistDefinitions, checklistDefinitionStores } from "../../db/schema/checklistDefinition.js"
import { loadPeopleByOccupation, peopleToCheck } from "../../jobs/auditPeople.js"
import type { DbTransaction } from "../audit/audit.service.js"
import type { UniformQuestion } from "./dressTypeOverview.js"

export const groupValues = <T, V>(rows: readonly T[], key: (row: T) => string, value: (row: T) => V): Map<string, V[]> => {
    const groups = new Map<string, V[]>()
    for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), value(row)])
    return groups
}

/** A team check and where its people come from: picked by name, or through an occupation unless left out. */
export type TeamCheck = Omit<UniformQuestion, "people"> & {
    id: string
    pickedIds: string[]
    /** Everyone its occupations bring in, the ones left out included. */
    followedIds: string[]
    leftOut: string[]
    /** Who is checked today. */
    personIds: string[]
}

/** Every live team check, with who it checks today. */
export const loadTeamChecks = async (exec: typeof db | DbTransaction = db): Promise<TeamCheck[]> => {
    const rows = await exec.select({
        id: checklistDefinitionItems.id,
        label: checklistDefinitionItems.label,
        items: checklistDefinitionItems.accessories,
        itemsByType: checklistDefinitionItems.accessoriesByType,
        occupations: checklistDefinitionItems.auditOccupations,
        leftOut: checklistDefinitionItems.auditLeftOut,
        definitionId: checklistDefinitions.id,
        name: checklistDefinitions.name,
        isActive: checklistDefinitions.isActive,
        scoringMode: checklistDefinitions.scoringMode,
    }).from(checklistDefinitionItems)
        .innerJoin(checklistDefinitions, eq(checklistDefinitions.id, checklistDefinitionItems.definitionId))
        .where(and(isNull(checklistDefinitions.deletedAt), eq(checklistDefinitionItems.itemType, "AUDIT")))
        .orderBy(asc(checklistDefinitions.createdAt), asc(checklistDefinitionItems.order))
    const [storeLinks, picked] = await Promise.all([
        exec.select({ definitionId: checklistDefinitionStores.definitionId, storeId: checklistDefinitionStores.storeId }).from(checklistDefinitionStores)
            .innerJoin(checklistDefinitions, and(eq(checklistDefinitions.id, checklistDefinitionStores.definitionId), isNull(checklistDefinitions.deletedAt))),
        exec.select({ itemId: checklistDefinitionItemAuditUsers.itemId, id: users.id, storeId: users.storeId }).from(checklistDefinitionItemAuditUsers)
            .innerJoin(users, and(eq(users.id, checklistDefinitionItemAuditUsers.userId), eq(users.isActive, true))),
    ])
    const storesOf = groupValues(storeLinks, (l) => l.definitionId, (l) => l.storeId)
    const pickedFor = groupValues(picked, (p) => p.itemId, ({ id, storeId }) => ({ id, storeId }))
    const byOccupation = await loadPeopleByOccupation(
        [...new Set(rows.filter((r) => r.occupations?.length).flatMap((r) => storesOf.get(r.definitionId) ?? []))],
        [...new Set(rows.flatMap((r) => r.occupations ?? []))],
    )
    return rows.map((row): TeamCheck => {
        const storeIds = storesOf.get(row.definitionId) ?? []
        const pickedHere = pickedFor.get(row.id) ?? []
        return {
            id: row.id,
            label: row.label,
            items: row.items ?? [],
            itemsByType: row.itemsByType ?? {},
            storeIds,
            audit: { id: row.definitionId, name: row.name, isActive: row.isActive },
            isUniformList: row.scoringMode === "POINTS",
            pickedIds: pickedHere.map((p) => p.id),
            followedIds: peopleToCheck([], row.occupations, byOccupation, storeIds).map((p) => p.id),
            leftOut: row.leftOut ?? [],
            personIds: peopleToCheck(pickedHere, row.occupations, byOccupation, storeIds, row.leftOut).map((p) => p.id),
        }
    })
}
