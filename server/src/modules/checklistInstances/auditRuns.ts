import { and, asc, desc, eq, sql, type SQL } from "drizzle-orm"
import { z } from "zod"
import { db } from "../../config/db.js"
import { checklistDefinitions, checklistInstanceItems, checklistInstances } from "../../db/schema/index.js"
import { CHECKLIST_RECURRENCES } from "../../db/schema/checklistDefinition.js"
import { CHECKLIST_VERIFICATION_STATUSES } from "../../db/schema/checklistInstance.js"
import { marksEarnedExpr, marksMaxExpr } from "../checklistReports/checklistReport.service.js"
import { round1 } from "../scores/scoreFormulas.js"
import { listChecklistInstancesQuerySchema } from "./checklistInstance.validation.js"
import { instanceSearchCondition } from "./checklistInstanceSearch.js"
import { buildMeta, completionCondition, countInstances, hydrateInstances, instanceConditions, paginate, type InstanceListFilter } from "./checklistInstanceShared.js"

const AUDIT_SORTS = ["recent", "low", "high", "title"] as const

export const auditRunsQuerySchema = listChecklistInstancesQuerySchema
    .pick({ page: true, limit: true, from: true, to: true, status: true, definitionId: true, storeId: true, assigneeId: true, q: true })
    .extend({
        departmentId: z.string().min(1).max(191).optional(),
        recurrence: z.enum(CHECKLIST_RECURRENCES).optional(),
        approval: z.enum(CHECKLIST_VERIFICATION_STATUSES).optional(),
        marks: z.enum(["full", "cut"]).optional(),
        sort: z.enum(AUDIT_SORTS).default("recent"),
    })
export type AuditRunsQuery = z.infer<typeof auditRunsQuerySchema>

const FINISHED = completionCondition("COMPLETED")
const RUN_MARKS = sql`SELECT ${marksEarnedExpr} / NULLIF(${marksMaxExpr}, 0) FROM ${checklistInstanceItems} WHERE ${checklistInstanceItems.instanceId} = ${checklistInstances.id}`
/** The share of its marks a finished audit scored, 0 to 1. Null while it is open: its marks are not final yet. */
const FINAL_SHARE = sql<number | null>`CASE WHEN ${FINISHED} THEN (${RUN_MARKS}) END`

const NEWEST = [desc(checklistInstances.periodStart), desc(checklistInstances.id)]
const ORDER: Readonly<Record<(typeof AUDIT_SORTS)[number], SQL[]>> = {
    recent: NEWEST,
    low: [sql`${FINAL_SHARE} IS NULL`, sql`${FINAL_SHARE} ASC`, ...NEWEST],
    high: [sql`${FINAL_SHARE} DESC`, ...NEWEST],
    title: [asc(checklistInstances.title), ...NEWEST],
}

const count = (condition: SQL) => sql<number>`COALESCE(SUM(CASE WHEN ${condition} THEN 1 ELSE 0 END), 0)`.mapWith(Number)

/** Every audit in reach, newest first, with the figures of the whole filtered set and the audits it can be narrowed to. */
export const auditRuns = async (scope: Pick<InstanceListFilter, "reviewerId" | "teamOf">, query: AuditRunsQuery) => {
    const p = paginate(query.page, query.limit)
    const { from, to, storeId, departmentId, assigneeId, recurrence, definitionId } = query
    const inReach = and(
        instanceConditions({ ...scope, cadence: "AUDIT", from, to, storeId, departmentId, assigneeId, recurrence }),
        query.q ? instanceSearchCondition(query.q) : undefined,
    )
    // The figures leave out what a figure itself picks, so choosing one never changes the others.
    const counted = and(inReach, definitionId ? eq(checklistInstances.definitionId, definitionId) : undefined)
    const listed = and(
        counted,
        query.status ? completionCondition(query.status) : undefined,
        query.approval ? eq(checklistInstances.verificationStatus, query.approval) : undefined,
        query.marks ? sql`${FINAL_SHARE} ${query.marks === "full" ? sql`>= 1` : sql`< 1`}` : undefined,
    )

    const [total, [figures], audits, rows] = await Promise.all([
        countInstances(listed),
        db.select({
            total: sql<number>`COUNT(*)`.mapWith(Number),
            finished: count(FINISHED),
            due: count(completionCondition("DUE")),
            overdue: count(completionCondition("OVERDUE")),
            averagePct: sql<string | null>`AVG(${FINAL_SHARE}) * 100`,
        }).from(checklistInstances).where(counted),
        db.selectDistinct({ id: checklistDefinitions.id, name: checklistDefinitions.name })
            .from(checklistInstances)
            .innerJoin(checklistDefinitions, eq(checklistDefinitions.id, checklistInstances.definitionId))
            .where(inReach)
            .orderBy(asc(checklistDefinitions.name)),
        db.select().from(checklistInstances).where(listed).orderBy(...ORDER[query.sort]).limit(p.limit).offset(p.offset),
    ])

    const averagePct = figures?.averagePct == null ? null : round1(Number(figures.averagePct))
    return { data: await hydrateInstances(rows), meta: buildMeta(p, total), figures: { ...figures, averagePct }, audits }
}
