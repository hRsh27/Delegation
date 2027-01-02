import { scheduleJob } from '../utils/jobTracker.js';
import { and, gt, inArray, isNotNull, isNull, or, sql } from "drizzle-orm"
import { db } from "../config/db.js"
import { checklistInstances, checklistInstanceAssignees, checklistInstanceItems } from "../db/schema/index.js"
import { notificationService } from "../modules/notifications/notification.service.js"
import { settingsService } from "../modules/settings/settings.service.js"
import { deadlineExpr, localNowExpr, parentNotDeletedExpr } from "../modules/checklistInstances/checklistInstance.service.js"
import { veryCriticalRunSql } from "../modules/checklistInstances/checklistInstanceShared.js"
import { asleepRunSql, missedInstanceIds, notSubmittedRunSql, unfinishedRunSql } from "../modules/checklistInstances/checklistMissedRun.js"
import { photoOwedOn } from "../modules/checklistInstances/answerPhotoSql.js"
import { hasRunClosingPassed, runClosingMs } from "../modules/checklistInstances/checklistRunEnd.js"
import { formatClock } from "../modules/checklistDefinitions/lateWindow.js"
import { env } from "../config/env.js"
import { groupValues } from "../utils/groupBy.js"

const NOTIFIER_BATCH_SIZE = 500;

/** Questions on a run answered without their photo. */
const photosMissingSql = sql`(SELECT COALESCE(SUM(${photoOwedOn("i", "`ChecklistInstance`")}), 0) FROM ${checklistInstanceItems} i WHERE i.instanceId = ${checklistInstances.id})`

const isOverdue = sql`${deadlineExpr} <= ${localNowExpr}
  AND ${parentNotDeletedExpr}
  AND NOT ${asleepRunSql}
  AND ${checklistInstances.periodStart} >= DATE_SUB(DATE(${localNowExpr}), INTERVAL (3 + ${checklistInstances.lateDays}) DAY)`
const isOverdueAndIncomplete = and(unfinishedRunSql, isOverdue)

export const notifyOverdueInstances = async () => {
    if (!settingsService.getCached().notifyChecklistOverdueReminders) return

    const rows = await db.select({
        id: checklistInstances.id,
        title: checklistInstances.title,
        storeId: checklistInstances.storeId,
        periodStart: checklistInstances.periodStart,
        periodEnd: checklistInstances.periodEnd,
        cutoffTime: checklistInstances.cutoffTime,
        opensTime: checklistInstances.opensTime,
        lateUntilTime: checklistInstances.lateUntilTime,
        lateDays: checklistInstances.lateDays,
        staysOpen: checklistInstances.staysOpen,
        veryCritical: veryCriticalRunSql,
        unfinished: sql<number>`CASE WHEN ${unfinishedRunSql} THEN 1 ELSE 0 END`,
        photosMissing: sql<number>`${photosMissingSql}`,
    })
        .from(checklistInstances)
        .where(and(notSubmittedRunSql, isOverdue, isNull(checklistInstances.overdueNotifiedAt)))
        .limit(NOTIFIER_BATCH_SIZE)

    if (rows.length === NOTIFIER_BATCH_SIZE) {
        console.warn(`Checklist overdue notifier: hit the ${NOTIFIER_BATCH_SIZE}-instance batch cap — remaining instances will be picked up on the next sweep.`)
    }
    if (!rows.length) return

    const instanceIds = rows.map((r) => r.id)
    const missedIds = await missedInstanceIds(instanceIds)
    const closingPassed = new Set(
        rows.filter((r) => hasRunClosingPassed(r, Date.now(), env.CHECKLIST_TIMEZONE_OFFSET_MINUTES)).map((r) => r.id),
    )
    const closedIds = new Set([...missedIds].filter((id) => closingPassed.has(id)))
    const assigneeLinks = await db.select().from(checklistInstanceAssignees).where(inArray(checklistInstanceAssignees.instanceId, instanceIds))
    const assigneeIdsByInstance = new Map<string, string[]>()
    for (const link of assigneeLinks) {
        const list = assigneeIdsByInstance.get(link.instanceId) ?? []
        list.push(link.userId)
        assigneeIdsByInstance.set(link.instanceId, list)
    }

    const notifiedIds: string[] = []
    for (const row of rows) {
        try {
            await notificationService.notifyChecklistOverdue({
                _id: row.id,
                title: row.title,
                storeId: row.storeId,
                // A run with late days, or one that stays open, reminds its people through sendPendingNotices; here only the store's PC hears of it.
                assigneeIds: row.lateDays > 0 || row.staysOpen ? [] : assigneeIdsByInstance.get(row.id) ?? [],
                closed: closedIds.has(row.id),
                veryCritical: !!row.veryCritical,
                draft: Number(row.unfinished) ? undefined : { photosMissing: Number(row.photosMissing) },
                fillUntil: !closedIds.has(row.id) && row.lateUntilTime ? formatClock(row.lateUntilTime) : undefined,
            })
            notifiedIds.push(row.id)
        } catch (err) {
            console.error(`Checklist overdue notification failed for instance ${row.id}:`, err)
        }
    }

    if (notifiedIds.length) {
        await db.update(checklistInstances)
            .set({ overdueNotifiedAt: new Date(), updatedAt: new Date() })
            .where(inArray(checklistInstances.id, notifiedIds))
    }
}

const notifyLateWindowEnded = async () => {
    if (!settingsService.getCached().notifyChecklistOverdueReminders) return

    const candidates = await db.select({
        id: checklistInstances.id,
        title: checklistInstances.title,
        storeId: checklistInstances.storeId,
        periodStart: checklistInstances.periodStart,
        periodEnd: checklistInstances.periodEnd,
        cutoffTime: checklistInstances.cutoffTime,
        opensTime: checklistInstances.opensTime,
        lateUntilTime: checklistInstances.lateUntilTime,
        lateDays: checklistInstances.lateDays,
        veryCritical: veryCriticalRunSql,
    })
        .from(checklistInstances)
        .where(and(isOverdueAndIncomplete, or(isNotNull(checklistInstances.lateUntilTime), gt(checklistInstances.lateDays, 0)), isNull(checklistInstances.lateEndNotifiedAt)))
        .limit(NOTIFIER_BATCH_SIZE)

    const ended = candidates.filter((r) => hasRunClosingPassed(r, Date.now(), env.CHECKLIST_TIMEZONE_OFFSET_MINUTES))
    const notifiedIds: string[] = []
    for (const row of ended) {
        try {
            await notificationService.notifyChecklistOverdue({ _id: row.id, title: row.title, storeId: row.storeId, assigneeIds: [], closed: true, veryCritical: !!row.veryCritical })
            notifiedIds.push(row.id)
        } catch (err) {
            console.error(`Checklist late-window notification failed for instance ${row.id}:`, err)
        }
    }

    if (notifiedIds.length) {
        await db.update(checklistInstances)
            .set({ lateEndNotifiedAt: new Date(), updatedAt: new Date() })
            .where(inArray(checklistInstances.id, notifiedIds))
    }
}

const LATE_REMINDER_LEAD_MINUTES = 30

const remindLateWindowClosing = async () => {
    if (!settingsService.getCached().notifyChecklistOverdueReminders) return

    const candidates = await db.select({
        id: checklistInstances.id,
        title: checklistInstances.title,
        periodStart: checklistInstances.periodStart,
        periodEnd: checklistInstances.periodEnd,
        cutoffTime: checklistInstances.cutoffTime,
        opensTime: checklistInstances.opensTime,
        lateUntilTime: checklistInstances.lateUntilTime,
        lateDays: checklistInstances.lateDays,
    })
        .from(checklistInstances)
        .where(and(isOverdueAndIncomplete, isNotNull(checklistInstances.lateUntilTime), isNull(checklistInstances.lateReminderNotifiedAt)))
        .limit(NOTIFIER_BATCH_SIZE)

    const now = Date.now()
    const closing = candidates.filter((r) => {
        const left = runClosingMs(r, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES) - now
        return left > 0 && left <= LATE_REMINDER_LEAD_MINUTES * 60_000
    })
    if (!closing.length) return

    const links = await db.select().from(checklistInstanceAssignees).where(inArray(checklistInstanceAssignees.instanceId, closing.map((r) => r.id)))
    const assigneesByInstance = groupValues(links, (link) => link.instanceId, (link) => link.userId)

    const notifiedIds: string[] = []
    for (const row of closing) {
        try {
            await notificationService.notifyChecklistLateWindowClosing({
                _id: row.id,
                title: row.title,
                assigneeIds: assigneesByInstance.get(row.id) ?? [],
                minutesLeft: Math.max(1, Math.round((runClosingMs(row, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES) - now) / 60_000)),
                closesAt: formatClock(row.lateUntilTime as string),
            })
            notifiedIds.push(row.id)
        } catch (err) {
            console.error(`Checklist late-window reminder failed for instance ${row.id}:`, err)
        }
    }

    if (notifiedIds.length) {
        await db.update(checklistInstances)
            .set({ lateReminderNotifiedAt: new Date(), updatedAt: new Date() })
            .where(inArray(checklistInstances.id, notifiedIds))
    }
}

const sweep = async () => {
    await notifyOverdueInstances()
    await remindLateWindowClosing()
    await notifyLateWindowEnded()
}

export const startChecklistOverdueNotifier = () => {
    sweep().catch((err) => console.error("Initial checklist overdue notification sweep failed:", err))
    scheduleJob("checklist-overdue-notifier", "*/10 * * * *", 10, () => sweep())
}
