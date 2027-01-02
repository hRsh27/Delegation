import { and, asc, eq, inArray, isNull, ne } from "drizzle-orm"
import { db } from "../../config/db.js"
import { checklistDefinitionAssignees, checklistDefinitions, checklistDefinitionStores, users } from "../../db/schema/index.js"
import { groupValues } from "../../utils/groupBy.js"
import { settingsService } from "../settings/settings.service.js"
import { isInsideDayPart, type DayPart } from "./dayPart.js"
import { leaveUserIdsOn } from "./leaveLookup.js"

/**
 * The very critical daily checklists, such as opening the shutter, that nobody else at the person's store would do
 * while they are away. Whoever adds or approves the leave is told, so that somebody covers.
 */
export const uncoveredVeryCritical = async ({ userId, startDate, dayPart }: { userId: string; startDate: string; dayPart: DayPart }): Promise<string[]> => {
    const mine = await db.select({ id: checklistDefinitions.id, name: checklistDefinitions.name, opensTime: checklistDefinitions.opensTime, cutoffTime: checklistDefinitions.cutoffTime, storeId: users.storeId })
        .from(checklistDefinitions)
        .innerJoin(checklistDefinitionAssignees, eq(checklistDefinitionAssignees.definitionId, checklistDefinitions.id))
        .innerJoin(users, eq(users.id, checklistDefinitionAssignees.userId))
        .where(and(
            eq(checklistDefinitionAssignees.userId, userId),
            eq(checklistDefinitions.isVeryCritical, true),
            eq(checklistDefinitions.isActive, true),
            eq(checklistDefinitions.recurrence, "DAILY"),
            eq(checklistDefinitions.includeOnLeave, false),
            isNull(checklistDefinitions.deletedAt),
        ))
        .orderBy(asc(checklistDefinitions.name))
    const { halfDayTime } = settingsService.getCached()
    const skipped = mine.filter((d) => isInsideDayPart(d, dayPart, halfDayTime))
    if (!skipped.length) return []

    const ids = skipped.map((d) => d.id)
    const [others, storeLinks] = await Promise.all([
        db.select({ definitionId: checklistDefinitionAssignees.definitionId, id: users.id, storeId: users.storeId })
            .from(checklistDefinitionAssignees).innerJoin(users, eq(users.id, checklistDefinitionAssignees.userId))
            .where(and(inArray(checklistDefinitionAssignees.definitionId, ids), ne(users.id, userId), eq(users.isActive, true))),
        db.select({ definitionId: checklistDefinitionStores.definitionId, storeId: checklistDefinitionStores.storeId })
            .from(checklistDefinitionStores).where(inArray(checklistDefinitionStores.definitionId, ids)),
    ])
    const away = await leaveUserIdsOn(startDate, [...new Set(others.map((o) => o.id))])
    const storesOf = groupValues(storeLinks, (l) => l.definitionId, (l) => l.storeId)
    // On a checklist for several stores each store has its own copy, so only people of the same store can cover.
    const covers = (definitionId: string, storeId: string | null, other: { storeId: string | null }) =>
        (storesOf.get(definitionId)?.length ?? 0) <= 1 || !storeId || other.storeId === storeId
    return skipped
        .filter((d) => !others.some((o) => o.definitionId === d.id && !away.has(o.id) && covers(d.id, d.storeId, o)))
        .map((d) => d.name)
}
