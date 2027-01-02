import { db } from "../../config/db.js"
import {
    checklistInstances,
    checklistInstanceAssignees,

    checklistInstanceItems,

    checklistInstanceItemSubmissions,
    checklistInstanceItemSubmissionAccessories,
    checklistInstanceItemSubmissionImages,

    users,

    stores,
    departments,
    auditLogs,
    holidays,
    checklistDefinitions,

} from "../../db/schema/index.js"
import { eq, and, inArray, desc, asc, sql, gt, isNull, lte, ne, type SQL } from "drizzle-orm"
import { isHandedIn, runDeadlineMs } from "./checklistRunEnd.js"
import { doneWithPhotoOn } from "./answerPhotoSql.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { env } from "../../config/env.js"
import { checklistReportService, type ChecklistReportQuery } from "./checklistReport.service.js"
import { unansweredWeightExpr, weightedGoodExpr, weightedScoredExpr, weightedGoodForDepartment, weightedScoredForDepartment } from "../checklistReports/checklistReport.service.js"
import type { ChecklistReportScope } from "./checklistReportScope.js"
import { auditInDays } from "./auditDay.js"
import { hasExtraDay, isIdleHolidayRun, loadOffDayRules, type RunAssignee } from "../scores/offDayRules.js"
import { isRankable, metDeadlinePct, onTimeOfFinishedPct, pooledCompliancePct, runCompletionPct, tallyRuns, type RunOutcome } from "../scores/scoreFormulas.js"
import { isAdminOrPc } from "../../utils/roles.js"
import { clockParts } from "../../utils/clock.js"
import { notAuditExpr, parentNotDeletedExpr, paginate, buildMeta, isHod, instanceInWholeDepartmentCondition, instanceInTeamCondition, headTeamOf } from "./checklistInstanceShared.js"
import { addRunQuestions, emptyQuestionTally, fillCountsOf, type FillCounts, type QuestionTally } from "./fillCounts.js"
import { countsIn } from "../departments/departmentTeams.js"
import { foldDayStates } from "./foldDayStates.js"
import { exhibitionDayCover } from "./exhibitionRunPlan.js"
import { groupBy as groupRows } from "../../utils/groupBy.js"
import { accessoriesForPerson, inListOrder, loadAuditLists } from "./auditLists.js"

const NO_LISTS = { accessories: null, accessoriesFemale: null, accessoriesMale: null, accessoriesByType: null }

export const auditHistory = async (user: AccessTokenPayload, filter: { from?: string; to?: string; storeId?: string; personId?: string; page?: number; limit?: number }) => {
    const p = paginate(filter.page, filter.limit)
    const conditions = [eq(checklistInstanceItemSubmissions.isDone, true), parentNotDeletedExpr]
    if (filter.personId) conditions.push(eq(checklistInstanceItemSubmissions.userId, filter.personId))
    if (filter.storeId) conditions.push(eq(checklistInstances.storeId, filter.storeId))
    const inDays = auditInDays(filter)
    if (inDays) conditions.push(inDays)
    if (!isAdminOrPc(user.role)) {
        const teamOf = headTeamOf(user)
        if (!teamOf) return { data: [], meta: buildMeta(p, 0) }
        conditions.push(instanceInTeamCondition(teamOf))
    }
    const where = and(...conditions)

    const [countRow] = await db.select({ n: sql<number>`COUNT(*)` })
        .from(checklistInstanceItemSubmissions)
        .innerJoin(checklistInstanceItems, eq(checklistInstanceItems.id, checklistInstanceItemSubmissions.itemId))
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceItems.instanceId))
        .innerJoin(users, eq(users.id, checklistInstanceItemSubmissions.userId))
        .where(where)
    const total = Number(countRow?.n ?? 0)

    const rows = await db.select({
        id: checklistInstanceItemSubmissions.id,
        remarks: checklistInstanceItemSubmissions.remarks,
        isNotApplicable: checklistInstanceItemSubmissions.isNotApplicable,
        completedAt: checklistInstanceItemSubmissions.completedAt,
        itemLabel: checklistInstanceItems.label,
        checklistTitle: checklistInstances.title,
        periodStart: checklistInstances.periodStart,
        storeId: checklistInstances.storeId,
        storeName: stores.name,
        personFirstName: users.firstName,
        personLastName: users.lastName,
        personIsActive: users.isActive,
        personGender: users.gender,
        dressTypeId: checklistInstanceItemSubmissions.dressTypeId,
        definitionItemId: checklistInstanceItems.definitionItemId,
    })
        .from(checklistInstanceItemSubmissions)
        .innerJoin(checklistInstanceItems, eq(checklistInstanceItems.id, checklistInstanceItemSubmissions.itemId))
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceItems.instanceId))
        .innerJoin(users, eq(users.id, checklistInstanceItemSubmissions.userId))
        .leftJoin(stores, eq(stores.id, checklistInstances.storeId))
        .where(where)
        .orderBy(desc(checklistInstanceItemSubmissions.completedAt), asc(checklistInstanceItemSubmissions.id))
        .limit(p.limit).offset(p.offset)
    if (!rows.length) return { data: [], meta: buildMeta(p, total) }

    const submissionIds = rows.map((r) => r.id)
    const accessories = await db.select().from(checklistInstanceItemSubmissionAccessories)
        .where(inArray(checklistInstanceItemSubmissionAccessories.submissionId, submissionIds))
    const accessoriesOf = groupRows(accessories, (a) => a.submissionId)
    const auditLists = await loadAuditLists(rows.map((r) => r.definitionItemId))
    const images = await db.select().from(checklistInstanceItemSubmissionImages)
        .where(inArray(checklistInstanceItemSubmissionImages.submissionId, submissionIds))
        .orderBy(asc(checklistInstanceItemSubmissionImages.createdAt), asc(checklistInstanceItemSubmissionImages.id))

    const filesOf = (submissionId: string, purpose: (typeof images)[number]["purpose"]) => images
        .filter((img) => img.submissionId === submissionId && img.purpose === purpose)
        .map(({ id, url, originalFilename, mimeType, captureMethod, createdAt }) => ({ id, url, originalFilename, mimeType, captureMethod, createdAt }))

    const data = rows.map(({ personGender, dressTypeId, definitionItemId, ...r }) => ({
        ...r,
        accessories: inListOrder(
            accessoriesOf.get(r.id) ?? [],
            accessoriesForPerson(auditLists.get(definitionItemId ?? "") ?? NO_LISTS, { gender: personGender, dressTypeId }),
        ).map((a) => ({ name: a.name, checked: a.checked })),
        images: filesOf(r.id, "UNIFORM"),
        proofs: filesOf(r.id, "PROOF"),
    }))
    return { data, meta: buildMeta(p, total) }
}

export const formerPeople = async () => {
    const people = await db.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        role: users.role,
        departmentName: departments.name,
        storeName: stores.name,
        updatedAt: users.updatedAt,
        deactivatedAt: users.deactivatedAt,
    })
        .from(users)
        .leftJoin(departments, eq(departments.id, users.departmentId))
        .leftJoin(stores, eq(stores.id, users.storeId))
        .where(eq(users.isActive, false))
    if (!people.length) return []
    const ids = people.map((p) => p.id)

    const [worked, assigned, audited, left] = await Promise.all([
        db.select({ userId: checklistInstanceItems.completedBy, n: sql<number>`COUNT(DISTINCT ${checklistInstanceItems.instanceId})` })
            .from(checklistInstanceItems)
            .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceItems.instanceId))
            .where(and(inArray(checklistInstanceItems.completedBy, ids), parentNotDeletedExpr))
            .groupBy(checklistInstanceItems.completedBy),
        db.select({ userId: checklistInstanceAssignees.userId, n: sql<number>`COUNT(DISTINCT ${checklistInstanceAssignees.instanceId})` })
            .from(checklistInstanceAssignees)
            .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceAssignees.instanceId))
            .where(and(inArray(checklistInstanceAssignees.userId, ids), parentNotDeletedExpr))
            .groupBy(checklistInstanceAssignees.userId),
        db.select({ userId: checklistInstanceItemSubmissions.userId, n: sql<number>`COUNT(*)` })
            .from(checklistInstanceItemSubmissions)
            .innerJoin(checklistInstanceItems, eq(checklistInstanceItems.id, checklistInstanceItemSubmissions.itemId))
            .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceItems.instanceId))
            .where(and(inArray(checklistInstanceItemSubmissions.userId, ids), eq(checklistInstanceItemSubmissions.isDone, true), parentNotDeletedExpr))
            .groupBy(checklistInstanceItemSubmissions.userId),
        db.select({ userId: auditLogs.entityId, at: sql<Date>`MAX(${auditLogs.createdAt})`.mapWith(auditLogs.createdAt) })
            .from(auditLogs).where(and(eq(auditLogs.entityType, "User"), eq(auditLogs.action, "OFFBOARD"), inArray(auditLogs.entityId, ids)))
            .groupBy(auditLogs.entityId),
    ])
    const count = (rows: { userId: string | null; n: number }[]) => new Map(rows.map((r) => [r.userId, Number(r.n)]))
    const workedBy = count(worked), assignedBy = count(assigned), auditedBy = count(audited)
    const leftBy = new Map(left.map((r) => [r.userId, r.at]))

    return people.map((p) => ({
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        role: p.role,
        departmentName: p.departmentName,
        storeName: p.storeName,
        leftAt: p.deactivatedAt ?? leftBy.get(p.id) ?? p.updatedAt,
        runsAssigned: assignedBy.get(p.id) ?? 0,
        runsWorked: workedBy.get(p.id) ?? 0,
        auditsOnThem: auditedBy.get(p.id) ?? 0,
    })).sort((a, b) => b.leftAt.getTime() - a.leftAt.getTime())
}

export const formerPeopleNames = async () => {
    return db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, email: users.email })
        .from(users)
        .where(eq(users.isActive, false))
        .orderBy(asc(users.firstName), asc(users.lastName))
}

export const personRuns = async (personId: string, filter: { page?: number; limit?: number }) => {
    const p = paginate(filter.page, filter.limit)
    const mine = sql`(
        ${checklistInstances.id} IN (SELECT a.instanceId FROM ${checklistInstanceAssignees} a WHERE a.userId = ${personId})
        OR ${checklistInstances.id} IN (SELECT i.instanceId FROM ${checklistInstanceItems} i WHERE i.completedBy = ${personId})
    )`
    const where = and(mine, parentNotDeletedExpr)

    const [countRow] = await db.select({ n: sql<number>`COUNT(*)` }).from(checklistInstances).where(where)
    const total = Number(countRow?.n ?? 0)

    const rows = await db.select({
        id: checklistInstances.id,
        title: checklistInstances.title,
        storeName: stores.name,
        periodStart: checklistInstances.periodStart,
        verificationStatus: checklistInstances.verificationStatus,
        total: sql<number>`COUNT(${checklistInstanceItems.id})`,
        done: sql<number>`COALESCE(SUM(${checklistInstanceItems.isDone}), 0)`,
        theirs: sql<number>`COALESCE(SUM(CASE WHEN ${checklistInstanceItems.completedBy} = ${personId} THEN 1 ELSE 0 END), 0)`,
    })
        .from(checklistInstances)
        .leftJoin(stores, eq(stores.id, checklistInstances.storeId))
        .leftJoin(checklistInstanceItems, eq(checklistInstanceItems.instanceId, checklistInstances.id))
        .where(where)
        .groupBy(checklistInstances.id, checklistInstances.title, stores.name, checklistInstances.periodStart, checklistInstances.verificationStatus)
        .orderBy(desc(checklistInstances.periodStart), desc(checklistInstances.id))
        .limit(p.limit).offset(p.offset)

    return {
        data: rows.map((r) => ({ ...r, total: Number(r.total), done: Number(r.done), theirs: Number(r.theirs) })),
        meta: buildMeta(p, total),
    }
}

type RunDepartment = { id: string; name: string }

const NO_DEPARTMENT: RunDepartment = { id: "no-department", name: "No department" }
const SHARED_DEPARTMENTS: RunDepartment = { id: "shared", name: "Shared by departments" }

/**
 * The one department each run is listed under: the one whose people have to fill it, so the figures of all departments
 * add up to the total. Narrowed to a department, a run it shares with others is its own.
 */
const runDepartments = async (runWhere: SQL | undefined, counted: { departmentId?: string; storeId?: string }) => {
    const [rows, all] = await Promise.all([
        db.selectDistinct({ runId: checklistInstanceAssignees.instanceId, departmentId: users.departmentId })
            .from(checklistInstanceAssignees)
            .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceAssignees.instanceId))
            .innerJoin(users, eq(users.id, checklistInstanceAssignees.userId))
            .where(runWhere),
        db.select({ id: departments.id, name: departments.name, reportsToId: departments.reportsToId }).from(departments),
    ])
    const names = new Map(all.map((d) => [d.id, d.name]))
    const homes = new Map(all.map((d) => [d.id, countsIn(d, counted)]))
    const byRun = new Map<string, Set<string>>()
    for (const { runId, departmentId } of rows) {
        const home = departmentId ? homes.get(departmentId) : undefined
        if (!home) continue
        const ids = byRun.get(runId)
        if (ids) ids.add(home)
        else byRun.set(runId, new Set([home]))
    }
    return (runId: string): RunDepartment => {
        const ids = [...(byRun.get(runId) ?? [])]
        const id = counted.departmentId && ids.includes(counted.departmentId) ? counted.departmentId : ids[0]
        if (!id) return NO_DEPARTMENT
        return ids.length > 1 && id !== counted.departmentId ? SHARED_DEPARTMENTS : { id, name: names.get(id) ?? NO_DEPARTMENT.name }
    }
}

// groupBy "scope" gives one row per checklist, store and assignee scope (a person's own copy shows up as its own row).
// groupBy "checklist" folds every scope and store of one checklist into a single row.
// "department" and "departmentPeople" are the same two, split by the department whose people the runs are for.
export const PERIOD_REPORT_GROUPINGS = ["scope", "checklist", "department", "departmentPeople"] as const
export type PeriodReportGrouping = (typeof PERIOD_REPORT_GROUPINGS)[number]

export const periodReport = async (user: AccessTokenPayload, from: string, to: string, storeId?: string, departmentId?: string, groupBy: PeriodReportGrouping = "scope", dailyOnly = false) => {
    const byChecklist = groupBy === "checklist" || groupBy === "department"
    const byDepartment = groupBy === "department" || groupBy === "departmentPeople"
    const DAY = 86_400_000
    const startMs = Date.parse(`${from}T00:00:00.000Z`)
    const endMs = Date.parse(`${to}T00:00:00.000Z`)
    const spanDays = Math.round((endMs - startMs) / DAY) + 1
    const kind: "day" | "month" = spanDays <= 31 ? "day" : "month"
    const dayKeys = Array.from({ length: spanDays }, (_, i) => new Date(startMs + i * DAY).toISOString().slice(0, 10))
    const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    const columns: { key: string; label: string }[] = []
    if (kind === "day") {
        for (const d of dayKeys) columns.push({ key: d, label: d })
    } else {
        const seen = new Set<string>()
        for (const d of dayKeys) {
            const key = d.slice(0, 7)
            if (seen.has(key)) continue
            seen.add(key)
            columns.push({ key, label: `${MONTHS[Number(key.slice(5, 7)) - 1]}${key.slice(0, 4) !== from.slice(0, 4) || spanDays > 366 ? ` ${key.slice(2, 4)}` : ""}` })
        }
    }
    type Figures = {
        due: number
        completed: number
        onTime: number
        late: number
        missed: number
        open: number
        rate: number | null
        completion: number | null
        compliance: number | null
        onTimeOfFinishedPct: number | null
        metDeadlinePct: number | null
        rankable: boolean
    } & FillCounts
    const figuresOf = (outcomes: Iterable<RunOutcome>, good: number, scored: number, questions: QuestionTally = emptyQuestionTally()): Figures => {
        const t = tallyRuns(outcomes)
        const metDeadline = metDeadlinePct(t.onTime, t.due)
        return {
            ...fillCountsOf(questions, good, scored),
            due: t.due, completed: t.completed, onTime: t.onTime, late: t.completed - t.onTime, missed: t.missed, open: t.open,
            rate: metDeadline,
            completion: runCompletionPct(t),
            compliance: pooledCompliancePct([{ weightedGood: good, weightedScored: scored }]),
            onTimeOfFinishedPct: onTimeOfFinishedPct(t.onTime, t.completed),
            metDeadlinePct: metDeadline,
            rankable: isRankable(t.due),
        }
    }
    const emptySummary: Figures = figuresOf([], 0, 0)
    const empty = {
        from, to, weekStart: from, kind, columns, days: kind === "day" ? dayKeys : ([] as string[]),
        holidays: {} as Record<string, string>, rows: [], summary: emptySummary,
        byStore: [] as (Figures & { storeId: string; storeName: string })[],
    }

    const conditions = [
        dailyOnly ? eq(checklistInstances.recurrence, "DAILY") : ne(checklistInstances.recurrence, "ONE_TIME"),
        // Overlap, not start: a whole-exhibition run that began before the window still covers its days in it.
        gt(checklistInstances.periodEnd, new Date(startMs)),
        lte(checklistInstances.periodStart, new Date(endMs)),
        parentNotDeletedExpr,
        notAuditExpr,
    ]
    if (storeId) conditions.push(eq(checklistInstances.storeId, storeId))
    if (!isAdminOrPc(user.role)) {
        if (!isHod(user) || !user.departmentId) return empty
        conditions.push(instanceInWholeDepartmentCondition(user.departmentId))
    } else if (departmentId) {
        conditions.push(instanceInWholeDepartmentCondition(departmentId))
    }

    const headDepartmentId = (!isAdminOrPc(user.role) ? user.departmentId : departmentId) || undefined

    const runs = await db.select({
        id: checklistInstances.id,
        definitionId: checklistInstances.definitionId,
        title: checklistInstances.title,
        storeId: checklistInstances.storeId,
        scopeKey: checklistInstances.scopeKey,
        recurrence: checklistInstances.recurrence,
        periodStart: checklistInstances.periodStart,
        periodEnd: checklistInstances.periodEnd,
        cutoffTime: checklistInstances.cutoffTime,
        opensTime: checklistInstances.opensTime,
        staysOpen: checklistInstances.staysOpen,
        verificationStatus: checklistInstances.verificationStatus,
        total: sql<number>`COUNT(${checklistInstanceItems.id})`,
        answered: sql<number>`COALESCE(SUM(${checklistInstanceItems.isDone}), 0)`,
        done: sql<number>`COALESCE(SUM(${doneWithPhotoOn("`ChecklistInstanceItem`", "`ChecklistInstance`")}), 0)`,
        lastDoneAt: sql<Date | null>`MAX(${checklistInstanceItems.completedAt})`.mapWith(checklistInstanceItems.completedAt),
        completedFirstAt: checklistInstances.completedFirstAt,
        wScored: headDepartmentId ? weightedScoredForDepartment(headDepartmentId) : weightedScoredExpr,
        wGood: headDepartmentId ? weightedGoodForDepartment(headDepartmentId) : weightedGoodExpr,
        wUnanswered: unansweredWeightExpr,
    })
        .from(checklistInstances)
        .leftJoin(checklistInstanceItems, eq(checklistInstanceItems.instanceId, checklistInstances.id))
        .where(and(...conditions))
        .groupBy(
            checklistInstances.id, checklistInstances.definitionId, checklistInstances.title, checklistInstances.storeId, checklistInstances.scopeKey, checklistInstances.recurrence,
            checklistInstances.periodStart, checklistInstances.periodEnd, checklistInstances.cutoffTime, checklistInstances.opensTime,
            checklistInstances.completedFirstAt, checklistInstances.staysOpen, checklistInstances.verificationStatus,
        )
    if (!runs.length) return empty

    const holidayRows = await db.select({ date: holidays.date, name: holidays.name }).from(holidays).where(and(inArray(holidays.date, dayKeys), eq(holidays.dayPart, "FULL")))
    const holidayByDate = Object.fromEntries(holidayRows.map((h) => [h.date, h.name]))
    const offDayRules = await loadOffDayRules(from, to)
    const extraDayRunIds = runs.filter((r) => hasExtraDay(offDayRules, r.periodStart.toISOString().slice(0, 10))).map((r) => r.id)
    const assigneesByRun = new Map<string, RunAssignee[]>()
    if (extraDayRunIds.length) {
        const assigneeRows = await db
            .select({ instanceId: checklistInstanceAssignees.instanceId, id: users.id, departmentId: users.departmentId, storeId: users.storeId })
            .from(checklistInstanceAssignees)
            .innerJoin(users, eq(users.id, checklistInstanceAssignees.userId))
            .where(inArray(checklistInstanceAssignees.instanceId, extraDayRunIds))
        for (const a of assigneeRows) {
            const list = assigneesByRun.get(a.instanceId)
            const entry = { id: a.id, departmentId: a.departmentId, storeId: a.storeId }
            if (list) list.push(entry)
            else assigneesByRun.set(a.instanceId, [entry])
        }
    }
    const storeIds = [...new Set(runs.map((r) => r.storeId))]
    const storeNames = new Map((await db.select({ id: stores.id, name: stores.name }).from(stores).where(inArray(stores.id, storeIds))).map((s) => [s.id, s.name]))

    const offsetMs = env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000
    const now = Date.now()
    const today = new Date(now + offsetMs).toISOString().slice(0, 10)
    const deadlineOf = (r: { periodStart: Date; periodEnd: Date; cutoffTime: string | null; opensTime: string | null }) =>
        runDeadlineMs(r, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES)

    type CellState = "done" | "late" | "missed" | "open" | "partial" | "holiday" | "off" | "noExhibition" | "upcoming" | "summary"
    type Run = typeof runs[number]
    const isFinished = (r: Run) => Number(r.total) > 0 && Number(r.done) === Number(r.total) && isHandedIn(r.verificationStatus)
    const stateOf = (r: Run): "done" | "late" | "missed" | "open" => {
        const complete = isFinished(r)
        const deadline = deadlineOf(r)
        const doneAt = r.completedFirstAt ?? r.lastDoneAt
        if (complete) return doneAt && doneAt.getTime() > deadline ? "late" : "done"
        return now >= deadline ? "missed" : "open"
    }
    /** Every answer is in, but it was never submitted and its time is up. */
    const isDraft = (r: Run) => stateOf(r) === "missed" && Number(r.total) > 0 && Number(r.answered) === Number(r.total)
    const pctOf = (good: number, scored: number) => pooledCompliancePct([{ weightedGood: good, weightedScored: scored }])
    /** Checked answers on a run, plus its unanswered checkable questions when it was missed (they count as not OK). */
    const scoredOf = (r: Run) => Number(r.wScored) + (stateOf(r) === "missed" ? Number(r.wUnanswered) : 0)
    const outcomeOf = (r: Run): RunOutcome => {
        const st = stateOf(r)
        return { id: r.id, complete: st === "done" || st === "late", onTime: st === "done", missed: st === "missed" }
    }

    const opensAtOf = (r: Run) => {
        let at = r.periodStart.getTime() - offsetMs
        if (r.opensTime) {
            const [oh, om] = clockParts(r.opensTime)
            at += (oh * 60 + om) * 60_000
        }
        return at
    }
    const countable = runs.filter((r) => {
        const total = Number(r.total), done = Number(r.done)
        if (total === 0) return false
        const date = r.periodStart.toISOString().slice(0, 10)
        // A run due on a day off drops out once its time is up. Until then it can still be filled, so it stays in view.
        if (now >= deadlineOf(r) && isIdleHolidayRun(offDayRules, { date, recurrence: r.recurrence, complete: isFinished(r), storeId: r.storeId, staysOpen: r.staysOpen }, hasExtraDay(offDayRules, date) ? assigneesByRun.get(r.id) ?? [] : [])) return false
        if (done === 0 && opensAtOf(r) > now) return false
        return true
    })

    const departmentOf = byDepartment ? await runDepartments(and(...conditions), { departmentId: headDepartmentId, storeId }) : undefined

    type Group = { department?: RunDepartment; definitionId: string; scopeKey: string; name: string; storeId: string; storeIds: Set<string>; runs: Run[] }
    const grouped = new Map<string, Group>()
    for (const r of countable) {
        const department = departmentOf?.(r.id)
        const key = [department?.id ?? "", r.definitionId, ...(byChecklist ? [] : [r.storeId, r.scopeKey])].join("|")
        const g = grouped.get(key) ?? { department, definitionId: r.definitionId, scopeKey: byChecklist ? "" : r.scopeKey, name: r.title, storeId: r.storeId, storeIds: new Set<string>(), runs: [] }
        g.runs.push(r)
        g.storeIds.add(r.storeId)
        g.name = r.title
        grouped.set(key, g)
    }
    const defs = grouped.size
        ? await db.select({ id: checklistDefinitions.id, name: checklistDefinitions.name, exhibitionRanges: checklistDefinitions.exhibitionRanges })
            .from(checklistDefinitions)
            .where(inArray(checklistDefinitions.id, [...new Set([...grouped.values()].map((g) => g.definitionId))]))
        : []
    const exhibitionsOf = new Map(defs.filter((d) => d.exhibitionRanges?.length).map((d) => [d.id, d.exhibitionRanges ?? []]))
    // A run's title can carry the assignee's name, so a folded row takes the checklist's own name.
    if (byChecklist) {
        const defNames = new Map(defs.map((d) => [d.id, d.name]))
        for (const g of grouped.values()) g.name = defNames.get(g.definitionId) ?? g.name
    }

    type Tally = { outcomes: RunOutcome[]; scored: number; good: number; questions: QuestionTally }
    const newTally = (): Tally => ({ outcomes: [], scored: 0, good: 0, questions: emptyQuestionTally() })
    const addRun = (t: Tally, r: Run) => {
        t.outcomes.push(outcomeOf(r))
        t.scored += scoredOf(r)
        t.good += Number(r.wGood)
        addRunQuestions(t.questions, { state: stateOf(r), total: Number(r.total), done: Number(r.done) })
    }
    const figuresOfTally = (t: Tally | undefined): Figures => figuresOf(t?.outcomes ?? [], t?.good ?? 0, t?.scored ?? 0, t?.questions)
    const totals = newTally()
    const storeTotals = new Map<string, Tally>()
    // A run from before the window is only here to fill in the days of an exhibition that carries on into it.
    const inWindow = (g: Group) => exhibitionsOf.has(g.definitionId) || g.runs.some((r) => r.periodStart.getTime() >= startMs)
    const rows = [...grouped.values()].filter(inWindow).map((g) => {
        const acc = newTally()
        const dayOf = (r: Run) => r.periodStart.toISOString().slice(0, 10)
        const byDay = groupRows(g.runs, dayOf)
        const exhibitions = exhibitionsOf.get(g.definitionId)
        const byMonth = new Map<string, Tally>()
        for (const r of g.runs) {
            const date = dayOf(r)
            // A run is counted in the window of its first day; earlier exhibition runs only fill in their days here.
            if (date < from) continue
            const month = byMonth.get(date.slice(0, 7)) ?? newTally()
            byMonth.set(date.slice(0, 7), month)
            const store = storeTotals.get(r.storeId) ?? newTally()
            storeTotals.set(r.storeId, store)
            for (const t of [acc, month, store, totals]) addRun(t, r)
        }

        const cells = columns.map((col) => {
            if (kind === "month") {
                return { date: col.key, state: "summary" as CellState, runId: null as string | null, done: 0, total: 0, ...figuresOfTally(byMonth.get(col.key)) }
            }
            const date = col.key
            let dayRuns = byDay.get(date)
            if (!dayRuns && exhibitions) {
                const cover = exhibitionDayCover(exhibitions, g.runs, date, today)
                if (cover === "none") return { date, state: "noExhibition" as CellState, runId: null as string | null, done: 0, total: 0, compliance: null as number | null }
                if (cover.length) dayRuns = cover
            }
            if (!dayRuns) {
                const state: CellState = holidayByDate[date] ? "holiday" : date >= today ? "upcoming" : "off"
                return { date, state, runId: null as string | null, done: 0, total: 0, compliance: null as number | null }
            }
            // One scope has one run a day. A folded checklist can have many, so the cell sums them.
            const last = dayRuns[dayRuns.length - 1]
            if (last && (!byChecklist || dayRuns.length === 1)) {
                return { date, state: stateOf(last) as CellState, runId: last.id, done: Number(last.done), total: Number(last.total), ...(isDraft(last) ? { drafts: 1 } : {}), compliance: pctOf(Number(last.wGood), scoredOf(last)) }
            }
            const drafts = dayRuns.filter(isDraft).length
            const states = dayRuns.map(stateOf)
            const missed = states.filter((s) => s === "missed").length
            const open = states.filter((s) => s === "open").length
            return {
                runs: { filled: states.length - missed - open, missed, open },
                ...(drafts ? { drafts } : {}),
                date, state: foldDayStates(states) as CellState, runId: null as string | null,
                done: dayRuns.reduce((n, r) => n + Number(r.done), 0),
                total: dayRuns.reduce((n, r) => n + Number(r.total), 0),
                compliance: pctOf(dayRuns.reduce((n, r) => n + Number(r.wGood), 0), dayRuns.reduce((n, r) => n + scoredOf(r), 0)),
            }
        })
        const onlyStore = g.storeIds.size === 1 ? g.storeId : ""
        return {
            ...(g.department ? { departmentId: g.department.id, departmentName: g.department.name } : {}),
            definitionId: g.definitionId,
            scopeKey: g.scopeKey,
            name: g.name,
            recurrence: g.runs[g.runs.length - 1]?.recurrence ?? "DAILY",
            storeId: onlyStore,
            storeName: g.storeIds.size > 1 ? `${g.storeIds.size} stores` : storeNames.get(g.storeId) ?? "Store",
            cells,
            ...figuresOfTally(acc),
        }
    }).sort((a, b) => a.name.localeCompare(b.name) || a.storeName.localeCompare(b.storeName))

    return {
        from,
        to,
        weekStart: from,
        kind,
        columns,
        days: kind === "day" ? dayKeys : ([] as string[]),
        holidays: holidayByDate,
        rows,
        byStore: [...storeTotals.entries()].map(([id, t]) => ({ storeId: id, storeName: storeNames.get(id) ?? "Store", ...figuresOfTally(t) })),
        summary: figuresOfTally(totals),
    }
}

export const periodDepartmentScores = async (user: AccessTokenPayload, from: string, to: string, storeId?: string) => {
    const isOrgWide = isAdminOrPc(user.role)
    const list = await db.select({ id: departments.id, name: departments.name }).from(departments)
        .where(isOrgWide ? isNull(departments.reportsToId) : eq(departments.id, user.departmentId ?? ""))
        .orderBy(asc(departments.name))
    const reports = await Promise.all(list.map((dep) => periodReport(user, from, to, storeId, dep.id)))
    return list.map((dep, i) => ({ departmentId: dep.id, departmentName: dep.name, ...reports[i]?.summary }))
}

export const complianceReport = async (scope: ChecklistReportScope | null, query: ChecklistReportQuery) => {
    return checklistReportService.complianceReport(scope, query)
}
