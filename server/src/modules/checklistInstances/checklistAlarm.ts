import { and, eq, gt, inArray, isNull, lt, not, or, sql } from "drizzle-orm"
import { db } from "../../config/db.js"
import { env } from "../../config/env.js"
import { checklistInstanceAssignees, checklistInstanceHeadAlarms, checklistInstances, departments, users } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { formatClock, neverCloses } from "../checklistDefinitions/lateWindow.js"
import { notifyMany } from "../notifications/notificationCore.js"
import { ALARM_TYPE } from "../notifications/urgentEmail.js"
import { ALARM_BATCH_SIZE, ALARM_RUN_COLUMNS, MINUTE_MS, alarmClock, dueDayText, notSnoozed, onMyList, openItemsExpr, openQuestionsByRun, questionsOpen, ringIsDue, wakeNow } from "./checklistAlarmParts.js"
import { myHeadAlarms, ringDueHeadAlarms } from "./checklistHeadAlarm.js"
import { isDepartmentHeadRole } from "../../utils/roles.js"
import { deadlineExpr, localNowExpr, parentNotDeletedExpr } from "./checklistInstanceShared.js"
import { asleepRunSql, runClosingSql } from "./checklistMissedRun.js"
import { describeRunEnd, runClosingMs, runDeadlineMs } from "./checklistRunEnd.js"
import { SNOOZE_CHOICES_BY_KIND, alarmKindOf, snoozeFits, snoozeUntil, type SnoozeChoice } from "./alarmSnooze.js"
import { runNoun } from "./runNoun.js"
import { groupBy } from "../../utils/groupBy.js"

export { alarmClock } from "./checklistAlarmParts.js"

/** A daily or one-time run also rings once this long before its cutoff, whatever the set times. */
export const ALARM_CLOSING_LEAD_MINUTES = 30

const timedRunExpr = inArray(checklistInstances.recurrence, ["DAILY", "ONE_TIME"])

/** A daily or one-time run is open from its opening time; a weekly or longer one from its due day. */
const startedExpr = or(
    and(timedRunExpr, sql`TIMESTAMP(DATE(${checklistInstances.periodStart}), COALESCE(CONCAT(${checklistInstances.opensTime}, ':00'), '00:00:00')) <= ${localNowExpr}`),
    and(not(timedRunExpr), sql`DATE(${checklistInstances.periodStart}) <= DATE(${localNowExpr})`),
)

/** Open and still fillable now, including its late window. */
const openNowWindow = and(startedExpr, sql`${runClosingSql} > ${localNowExpr}`)

const ringingWindow = and(
    eq(departments.alarmReminders, true),
    eq(users.isActive, true),
    inArray(checklistInstances.verificationStatus, ["NOT_SUBMITTED", "REJECTED"]),
    parentNotDeletedExpr,
    sql`${openItemsExpr} > 0`,
    openNowWindow,
    sql`NOT ${asleepRunSql}`,
)

const ringingRows = (extra?: ReturnType<typeof and>) =>
    db.select({
        assigneeRowId: checklistInstanceAssignees.id,
        userId: checklistInstanceAssignees.userId,
        snoozedUntil: checklistInstanceAssignees.alarmSnoozedUntil,
        rungAt: checklistInstanceAssignees.alarmRungAt,
        ...ALARM_RUN_COLUMNS,
    })
        .from(checklistInstanceAssignees)
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceAssignees.instanceId))
        .innerJoin(users, eq(users.id, checklistInstanceAssignees.userId))
        .innerJoin(departments, eq(departments.id, users.departmentId))
        .where(extra ? and(ringingWindow, extra) : ringingWindow)

type RingingRow = Awaited<ReturnType<typeof ringingRows>>[number]

const isPastDueDay = (row: RingingRow, nowMs: number) => runDeadlineMs(row, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES) <= nowMs

const alarmText = (row: RingingRow, nowMs: number): { title: string; message: string } => {
    const offset = env.CHECKLIST_TIMEZONE_OFFSET_MINUTES
    const open = Number(row.openItems)
    const noun = runNoun(row) === "audit" ? "Audit" : "Checklist"
    if (alarmKindOf(row.recurrence) === "CLOSING") {
        const dueAt = row.cutoffTime ? formatClock(row.cutoffTime) : "the end of the day"
        if (isPastDueDay(row, nowMs)) {
            return {
                title: `${noun} awaiting you (late): ${row.title}`,
                message: `Kindly fill it now. It was due at ${dueAt} and ${questionsOpen(open)}. You can still finish it until ${describeRunEnd(runClosingMs(row, offset), offset)}. It will count as filled late.`,
            }
        }
        const minutesLeft = Math.round((runDeadlineMs(row, offset) - nowMs) / MINUTE_MS)
        const soon = minutesLeft <= 60 ? ` (in ${Math.max(1, minutesLeft)} min)` : ""
        return {
            title: `${noun} awaiting you: ${row.title}`,
            message: `Kindly fill it. It is due at ${dueAt}${soon}, and ${questionsOpen(open)}.`,
        }
    }
    const lastChance = describeRunEnd(runClosingMs(row, offset), offset)
    if (isPastDueDay(row, nowMs)) {
        const until = neverCloses(row) ? "It stays open until you submit it." : `You can still finish it until ${lastChance}.`
        return {
            title: `${noun} awaiting you (late): ${row.title}`,
            message: `Kindly fill it now. It was due on ${dueDayText(row.periodStart)} and ${questionsOpen(open)}. ${until} It will count as filled late.`,
        }
    }
    const lateNote = neverCloses(row) ? " After today it counts as late." : row.lateDays > 0 ? ` After today it counts as late, and it closes at ${lastChance}.` : ""
    return {
        title: `${noun} awaiting you: ${row.title}`,
        message: `Kindly fill it today to stay on time; ${questionsOpen(open)}.${lateNote}`,
    }
}

const RING = { rungAt: checklistInstanceAssignees.alarmRungAt, snoozedUntil: checklistInstanceAssignees.alarmSnoozedUntil }

/** A daily or one-time run within 30 minutes of its cutoff that hasn't rung in those 30 minutes. */
const closingSoon = (now: Date) => and(
    timedRunExpr,
    sql`${deadlineExpr} > ${localNowExpr}`,
    sql`${deadlineExpr} <= DATE_ADD(${localNowExpr}, INTERVAL ${ALARM_CLOSING_LEAD_MINUTES} MINUTE)`,
    or(isNull(RING.rungAt), lt(RING.rungAt, new Date(now.getTime() - ALARM_CLOSING_LEAD_MINUTES * MINUTE_MS))),
)

/**
 * Rings every open, unfinished run once at each alarm time set in Settings, within a short grace after it; a
 * daily or one-time run once more 30 minutes before its cutoff; and any run again when a snooze the person chose runs
 * out. A run already rung for that moment, or still snoozed, is skipped.
 */
const ringDueFillerAlarms = async (now: Date) => {
    const due = await ringingRows(and(notSnoozed(RING, now), or(ringIsDue(RING, now), closingSoon(now)))).limit(ALARM_BATCH_SIZE)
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

/** The people on each run, then the heads of a missed critical one. */
export const ringDueAlarms = async (now = new Date()) => await ringDueFillerAlarms(now) + await ringDueHeadAlarms(now)

type AlarmRow = Pick<RingingRow, "instanceId" | "title" | "scoringMode" | "recurrence" | "periodStart" | "periodEnd" | "cutoffTime" | "opensTime" | "rungAt" | "snoozedUntil" | "openItems" | "staysOpen" | "lateDays">

const toAlarm = (row: AlarmRow, nowMs: number, extra: { closesAtMs: number; openQuestions: string[]; asHead: boolean }) => {
    const kind = alarmKindOf(row.recurrence)
    const deadlineMs = runDeadlineMs(row, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES)
    return {
        instanceId: row.instanceId,
        title: row.title,
        scoringMode: row.scoringMode,
        kind,
        /** Their team missed this critical run and it is theirs to complete now. */
        asHead: extra.asHead,
        deadlineAt: new Date(deadlineMs).toISOString(),
        closesAt: new Date(extra.closesAtMs).toISOString(),
        late: deadlineMs <= nowMs,
        staysOpen: neverCloses(row),
        /** When it last rang: the app rings its tone once for each new value. */
        rungAt: row.rungAt?.toISOString() ?? null,
        openItems: Number(row.openItems),
        openQuestions: extra.openQuestions,
        snoozeChoices: SNOOZE_CHOICES_BY_KIND[kind],
        /** When "tomorrow" would ring. */
        tomorrowAt: snoozeUntil("tomorrow", nowMs, alarmClock()).toISOString(),
        snoozedUntil: row.snoozedUntil && row.snoozedUntil.getTime() > nowMs ? row.snoozedUntil.toISOString() : null,
    }
}

/** The alarms of this person: runs rung at the latest set time, or snoozed past it, that are still open and unfinished. */
export const myRingingAlarms = async (user: AccessTokenPayload, now = new Date()) => {
    const nowMs = now.getTime()
    const [rows, headRows] = await Promise.all([
        ringingRows(and(
            eq(checklistInstanceAssignees.userId, user.sub),
            onMyList(RING, now),
        )),
        isDepartmentHeadRole(user.role) ? myHeadAlarms(user, now) : [],
    ])
    const questions = await openQuestionsByRun(rows.map((row) => row.instanceId))
    return [
        ...rows.map((row) => toAlarm(row, nowMs, {
            closesAtMs: runClosingMs(row, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES), openQuestions: questions.get(row.instanceId) ?? [], asHead: false,
        })),
        ...headRows.map((row) => toAlarm(row, nowMs, { closesAtMs: row.closesAtMs, openQuestions: row.openQuestions, asHead: true })),
    ]
}

/** The rows that hold when a run rings for this person: as one of the people on it, as a head, or both. */
const myAlarmRows = async (instanceId: string, userId: string) => {
    const [[link], [headAlarm]] = await Promise.all([
        db.select({ id: checklistInstanceAssignees.id }).from(checklistInstanceAssignees)
            .where(and(eq(checklistInstanceAssignees.instanceId, instanceId), eq(checklistInstanceAssignees.userId, userId))).limit(1),
        db.select({ id: checklistInstanceHeadAlarms.id }).from(checklistInstanceHeadAlarms)
            .where(and(eq(checklistInstanceHeadAlarms.instanceId, instanceId), eq(checklistInstanceHeadAlarms.userId, userId))).limit(1),
    ])
    if (!link && !headAlarm) throw AppError.forbidden("Only the people this alarm rings for can snooze it.")
    return { link, headAlarm }
}

export const snoozeAlarm = async (instanceId: string, choice: SnoozeChoice, user: Pick<AccessTokenPayload, "sub">) => {
    const [{ link, headAlarm }, [run]] = await Promise.all([
        myAlarmRows(instanceId, user.sub),
        db.select({ recurrence: checklistInstances.recurrence }).from(checklistInstances).where(eq(checklistInstances.id, instanceId)).limit(1),
    ])
    if (!run) throw AppError.forbidden("Only the people this alarm rings for can snooze it.")
    const nowMs = Date.now()
    const clock = alarmClock()
    if (!snoozeFits(alarmKindOf(run.recurrence), choice, nowMs, clock)) {
        throw AppError.badRequest("This alarm can't be snoozed that long. It closes soon.")
    }
    const snoozedUntil = snoozeUntil(choice, nowMs, clock)
    await Promise.all([
        link && db.update(checklistInstanceAssignees).set({ alarmSnoozedUntil: snoozedUntil }).where(eq(checklistInstanceAssignees.id, link.id)),
        headAlarm && db.update(checklistInstanceHeadAlarms).set({ snoozedUntil }).where(eq(checklistInstanceHeadAlarms.id, headAlarm.id)),
    ])
    return { instanceId, snoozedUntil: snoozedUntil.toISOString() }
}

/** Takes a snooze back: the alarm counts as ringing again at once. */
export const cancelSnooze = async (instanceId: string, user: Pick<AccessTokenPayload, "sub">) => {
    const { link, headAlarm } = await myAlarmRows(instanceId, user.sub)
    const now = new Date()
    await Promise.all([
        link && db.update(checklistInstanceAssignees)
            .set({ alarmSnoozedUntil: null, alarmRungAt: wakeNow(RING.rungAt, now) })
            .where(and(eq(checklistInstanceAssignees.id, link.id), gt(RING.snoozedUntil, now))),
        headAlarm && db.update(checklistInstanceHeadAlarms)
            .set({ snoozedUntil: null, rungAt: wakeNow(checklistInstanceHeadAlarms.rungAt, now) })
            .where(and(eq(checklistInstanceHeadAlarms.id, headAlarm.id), gt(checklistInstanceHeadAlarms.snoozedUntil, now))),
    ])
    return { instanceId, snoozedUntil: null }
}
