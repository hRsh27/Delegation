import { and, desc, eq, gte, isNull, lt, sql } from "drizzle-orm"
import { db } from "../../config/db.js"
import { checklistInstanceItems, checklistInstances, stores } from "../../db/schema/index.js"
import { buildMeta, completionCondition, dayStartUtc, paginate, parentNotDeletedExpr } from "./checklistInstanceShared.js"
import { peopleOfRuns } from "./checklistRunDeletion.js"
import { addDays } from "./checklistReportRange.js"

/** Every run that closed without being filled, by the rule the rest of the app counts as missed. */
export const missedRunSql = and(isNull(checklistInstances.deletedAt), parentNotDeletedExpr, completionCondition("MISSED"))

const itemsOfRun = (extra = sql``) => sql<number>`(SELECT COUNT(*) FROM ${checklistInstanceItems} mc WHERE mc.instanceId = ${checklistInstances.id}${extra})`

/** What nobody filled in these days, latest due day first, a page at a time. The count per day always covers the whole span. */
export const missedRuns = async ({ from, to, page, limit }: { from: string; to: string; page?: number; limit?: number }) => {
    const paging = paginate(page, limit)
    const where = and(missedRunSql, gte(checklistInstances.periodStart, dayStartUtc(from)), lt(checklistInstances.periodStart, dayStartUtc(addDays(to, 1))))
    const day = sql<string>`DATE_FORMAT(${checklistInstances.periodStart}, '%Y-%m-%d')`

    const [dayCounts, rows] = await Promise.all([
        db.select({ day, missed: sql`COUNT(*)`.mapWith(Number) }).from(checklistInstances).where(where).groupBy(day).orderBy(desc(day)),
        db.select({
            id: checklistInstances.id,
            title: checklistInstances.title,
            scoringMode: checklistInstances.scoringMode,
            recurrence: checklistInstances.recurrence,
            periodStart: checklistInstances.periodStart,
            storeName: stores.name,
            totalItems: itemsOfRun().mapWith(Number),
            doneItems: itemsOfRun(sql` AND mc.isDone = 1`).mapWith(Number),
        })
            .from(checklistInstances)
            .leftJoin(stores, eq(stores.id, checklistInstances.storeId))
            .where(where)
            .orderBy(desc(checklistInstances.periodStart), checklistInstances.title, checklistInstances.id)
            .limit(paging.limit).offset(paging.offset),
    ])
    const people = await peopleOfRuns(rows.map((run) => run.id))
    return {
        data: rows.map((run) => ({ ...run, assigneeNames: people.get(run.id)?.assigneeNames ?? [] })),
        meta: { ...buildMeta(paging, dayCounts.reduce((sum, { missed }) => sum + missed, 0)), days: dayCounts },
    }
}
