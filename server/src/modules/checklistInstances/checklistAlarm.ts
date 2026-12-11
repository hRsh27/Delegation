import { and, eq, inArray, isNull, lte, not, or, sql } from "drizzle-orm"
import { db } from "../../config/db.js"
import { env } from "../../config/env.js"
import { checklistInstanceAssignees, checklistInstanceItems, checklistInstances, departments, users } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { formatClock } from "../checklistDefinitions/lateWindow.js"
import { notifyMany } from "../notifications/notificationCore.js"
import { ALARM_TYPE } from "../notifications/urgentEmail.js"
import { deadlineExpr, localNowExpr, parentNotDeletedExpr } from "./checklistInstanceShared.js"
import { runClosingSql } from "./checklistMissedRun.js"
import { describeRunEnd, runClosingMs, runDeadlineMs } from "./checklistRunEnd.js"
import { DUE_ALARM_HOUR, SNOOZE_CHOICES_BY_KIND, alarmKindOf, snoozeFits, snoozeUntil, type AlarmKind, type SnoozeChoice } from "./alarmSnooze.js"
import { groupBy } from "../../utils/groupBy.js"

export const ALARM_LEAD_MINUTES = 30
const ALARM_BATCH_SIZE = 500
const MINUTE_MS = 60_000

const ALARM_REPEAT_MINUTES: Record<AlarmKind, number> = { CLOSING: 10, DUE: 30 }

const timedRunExpr = inArray(checklistInstances.recurrence, ["DAILY", "ONE_TIME"])

const openItemsExpr = sql<number>`(SELECT COUNT(*) FROM ${checklistInstanceItems} i WHERE i.instanceId = ${checklistInstances.id} AND i.isDone = 0)`

const dueAlarmStartSql = sql`TIMESTAMP(DATE(${checklistInstances.periodStart}), ${`${String(DUE_ALARM_HOUR).padStart(2, "0")}:00:00`})`

const closingWindow = and(
    timedRunExpr,
    sql`${deadlineExpr} > ${localNowExpr}`,
    sql`${deadlineExpr} <= DATE_ADD(${localNowExpr}, INTERVAL ${ALARM_LEAD_MINUTES} MINUTE)`,
)

const dueWindow = and(
    not(timedRunExpr),
    sql`${dueAlarmStartSql} <= ${localNowExpr}`,
    sql`${runClosingSql} > ${localNowExpr}`,
)

const ringingWindow = and(
    eq(departments.alarmReminders, true),
    eq(users.isActive, true),
    inArray(checklistInstances.verificationStatus, ["NOT_SUBMITTED", "REJECTED"]),
    parentNotDeletedExpr,
    sql`${openItemsExpr} > 0`,
    or(closingWindow, dueWindow),
)

const ringingRows = (extra?: ReturnType<typeof and>) =>
    db.select({
        assigneeRowId: checklistInstanceAssignees.id,
        userId: checklistInstanceAssignees.userId,
        snoozedUntil: checklistInstanceAssignees.alarmSnoozedUntil,
        instanceId: checklistInstances.id,
        title: checklistInstances.title,
        recurrence: checklistInstances.recurrence,
        periodStart: checklistInstances.periodStart,
        periodEnd: checklistInstances.periodEnd,
        cutoffTime: checklistInstances.cutoffTime,
        opensTime: checklistInstances.opensTime,
        lateUntilTime: checklistInstances.lateUntilTime,
        lateDays: checklistInstances.lateDays,
        openItems: openItemsExpr,
    })
        .from(checklistInstanceAssignees)
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceAssignees.instanceId))
        .innerJoin(users, eq(users.id, checklistInstanceAssignees.userId))
        .innerJoin(departments, eq(departments.id, users.departmentId))
        .where(extra ? and(ringingWindow, extra) : ringingWindow)

type RingingRow = Awaited<ReturnType<typeof ringingRows>>[number]

const DUE_DAY_FMT = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })

const questionsOpen = (open: number) => `${open} ${open === 1 ? "question is" : "questions are"} still open`

const isPastDueDay = (row: RingingRow, nowMs: number) => runDeadlineMs(row, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES) <= nowMs

const alarmText = (row: RingingRow, nowMs: number): { title: string; message: string } => {
    const offset = env.CHECKLIST_TIMEZONE_OFFSET_MINUTES
    const open = Number(row.openItems)
    if (alarmKindOf(row.recurrence) === "CLOSING") {
        const minutesLeft = Math.max(1, Math.round((runDeadlineMs(row, offset) - nowMs) / MINUTE_MS))
        const closesAt = row.cutoffTime ? formatClock(row.cutoffTime) : "the end of the day"
        return {
            title: `Checklist awaiting you: ${row.title}`,
            message: `Kindly fill it. It closes in ${minutesLeft} min, at ${closesAt}, and ${questionsOpen(open)}.`,
        }
    }
    const lastChance = describeRunEnd(runClosingMs(row, offset), offset)
    if (isPastDueDay(row, nowMs)) {
        return {
            title: `Checklist awaiting you (overdue): ${row.title}`,
            message: `Kindly fill it now. It was due on ${DUE_DAY_FMT.format(row.periodStart)} and ${questionsOpen(open)}. You can still finish it until ${lastChance}. It will count as filled late.`,
        }
    }
    const lateNote = row.lateDays > 0 ? ` After today it counts as late, and it closes at ${lastChance}.` : ""
    return {
        title: `Checklist awaiting you: ${row.title}`,
        message: `Kindly fill it today to stay on time; ${questionsOpen(open)}.${lateNote}`,
    }
}

const repeatDue = (now: Date) => or(
    isNull(checklistInstanceAssignees.alarmRungAt),
    and(timedRunExpr, lte(checklistInstanceAssignees.alarmRungAt, new Date(now.getTime() - ALARM_REPEAT_MINUTES.CLOSING * MINUTE_MS))),
    and(not(timedRunExpr), lte(checklistInstanceAssignees.alarmRungAt, new Date(now.getTime() - ALARM_REPEAT_MINUTES.DUE * MINUTE_MS))),
)

export const ringDueAlarms = async (now = new Date()) => {
    const due = await ringingRows(and(
        or(isNull(checklistInstanceAssignees.alarmSnoozedUntil), lte(checklistInstanceAssignees.alarmSnoozedUntil, now)),
        repeatDue(now),
    )).limit(ALARM_BATCH_SIZE)
    if (!due.length) return 0

    const byInstance = groupBy(due, (row) => row.instanceId)

    const rungRowIds: string[] = []
    for (const rows of byInstance.values()) {
        const first = rows[0]!
        try {
            await notifyMany(rows.map((r) => r.userId), {
                type: ALARM_TYPE,
                ...alarmText(first, now.getTime()),
                checklistInstanceId: first.instanceId,
            })
            rungRowIds.push(...rows.map((r) => r.assigneeRowId))
        } catch (err) {
            console.error(`Checklist alarm failed for instance ${first.instanceId}:`, err)
        }
    }

    if (rungRowIds.length) {
        await db.update(checklistInstanceAssignees).set({ alarmRungAt: now, alarmSnoozedUntil: null }).where(inArray(checklistInstanceAssignees.id, rungRowIds))
    }
    return rungRowIds.length
}

/** Enough to read on the alarm screen; the rest show as a count. */
export const ALARM_QUESTION_LIMIT = 30

/** The open questions of each run, in checklist order, at most ALARM_QUESTION_LIMIT per run. */
const openQuestionsByRun = async (instanceIds: string[]) => {
    if (!instanceIds.length) return new Map<string, string[]>()
    const items = await db.select({ instanceId: checklistInstanceItems.instanceId, label: checklistInstanceItems.label })
        .from(checklistInstanceItems)
        .where(and(inArray(checklistInstanceItems.instanceId, instanceIds), eq(checklistInstanceItems.isDone, false)))
        .orderBy(checklistInstanceItems.instanceId, checklistInstanceItems.order)
    const byRun = new Map<string, string[]>()
    for (const item of items) {
        const labels = byRun.get(item.instanceId) ?? []
        if (labels.length < ALARM_QUESTION_LIMIT) labels.push(item.label)
        byRun.set(item.instanceId, labels)
    }
    return byRun
}

export const myRingingAlarms = async (user: AccessTokenPayload) => {
    const rows = await ringingRows(eq(checklistInstanceAssignees.userId, user.sub))
    const questions = await openQuestionsByRun(rows.map((row) => row.instanceId))
    const nowMs = Date.now()
    const offset = env.CHECKLIST_TIMEZONE_OFFSET_MINUTES
    return rows.map((row) => {
        const kind = alarmKindOf(row.recurrence)
        return {
            instanceId: row.instanceId,
            title: row.title,
            kind,
            deadlineAt: new Date(runDeadlineMs(row, offset)).toISOString(),
            closesAt: new Date(runClosingMs(row, offset)).toISOString(),
            late: kind === "DUE" && isPastDueDay(row, nowMs),
            openItems: Number(row.openItems),
            openQuestions: questions.get(row.instanceId) ?? [],
            snoozeChoices: SNOOZE_CHOICES_BY_KIND[kind],
            snoozedUntil: row.snoozedUntil && row.snoozedUntil.getTime() > nowMs ? row.snoozedUntil.toISOString() : null,
        }
    })
}

export const snoozeAlarm = async (instanceId: string, choice: SnoozeChoice, user: AccessTokenPayload) => {
    const [link] = await db.select({ id: checklistInstanceAssignees.id, recurrence: checklistInstances.recurrence }).from(checklistInstanceAssignees)
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceAssignees.instanceId))
        .where(and(eq(checklistInstanceAssignees.instanceId, instanceId), eq(checklistInstanceAssignees.userId, user.sub)))
        .limit(1)
    if (!link) throw AppError.forbidden("Only the people filling this checklist can snooze its alarm.")
    const nowMs = Date.now()
    if (!snoozeFits(alarmKindOf(link.recurrence), choice, nowMs, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES)) {
        throw AppError.badRequest("This alarm can't be snoozed that long. It closes soon.")
    }
    const snoozedUntil = snoozeUntil(choice, nowMs, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES)
    await db.update(checklistInstanceAssignees).set({ alarmSnoozedUntil: snoozedUntil }).where(eq(checklistInstanceAssignees.id, link.id))
    return { instanceId, snoozedUntil: snoozedUntil.toISOString() }
}
