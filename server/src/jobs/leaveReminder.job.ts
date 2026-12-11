import { scheduleJob } from "../utils/jobTracker.js"
import { and, asc, eq, gte, inArray } from "drizzle-orm"
import { db } from "../config/db.js"
import { env } from "../config/env.js"
import { personLeaves, users } from "../db/schema/core.js"
import { orgLocalDate } from "../modules/checklistInstances/checklistReportRange.js"
import { activeDepartmentHeadIds } from "../modules/tickets/ticketApproval.js"
import { leaveUserIdsOn } from "../modules/leave/leaveLookup.js"
import { notifyLeaveFinalReminder, notifyLeaveHodReminder } from "../modules/leave/leaveNotifications.js"
import {
    LEAVE_REMINDER_FROM_HOUR, LEAVE_REMINDER_UNTIL_HOUR, leaveEscalationDue, leaveReminderDue, waitingSinceOf,
} from "../modules/leave/leaveRules.js"

const BATCH = 500
const HOUR_MS = 3_600_000

const orgLocalHour = (now: Date) => new Date(now.getTime() + env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000).getUTCHours()

/** Chases leave requests nobody has decided: the HOD on step 1, PC and Admin on step 2. Leave that has already ended is left alone. */
export const remindPendingLeave = async (now: Date = new Date()) => {
    const hour = orgLocalHour(now)
    if (hour < LEAVE_REMINDER_FROM_HOUR || hour >= LEAVE_REMINDER_UNTIL_HOUR) return

    const today = orgLocalDate(now)
    const rows = await db.select({
        id: personLeaves.id,
        userId: personLeaves.userId,
        startDate: personLeaves.startDate,
        endDate: personLeaves.endDate,
        status: personLeaves.status,
        createdAt: personLeaves.createdAt,
        hodApprovedAt: personLeaves.hodApprovedAt,
        reminderSentAt: personLeaves.reminderSentAt,
        firstName: users.firstName,
        lastName: users.lastName,
        departmentId: users.departmentId,
    })
        .from(personLeaves)
        .innerJoin(users, eq(users.id, personLeaves.userId))
        .where(and(inArray(personLeaves.status, ["PENDING", "PENDING_FINAL"]), gte(personLeaves.endDate, today), eq(users.isActive, true)))
        .orderBy(asc(personLeaves.createdAt))
        .limit(BATCH)

    for (const row of rows) {
        if (!leaveReminderDue(row, now)) continue
        const leave = {
            personId: row.userId,
            personName: `${row.firstName}${row.lastName ? ` ${row.lastName}` : ""}`,
            startDate: row.startDate,
            endDate: row.endDate,
            hours: (now.getTime() - waitingSinceOf(row).getTime()) / HOUR_MS,
        }
        try {
            if (row.status === "PENDING_FINAL") {
                await notifyLeaveFinalReminder(leave)
            } else {
                const heads = await activeDepartmentHeadIds(row.departmentId, [row.userId])
                const away = heads.length ? await leaveUserIdsOn(today, heads) : new Set<string>()
                await notifyLeaveHodReminder(leave, heads.filter((id) => !away.has(id)), leaveEscalationDue(row, now))
            }
            await db.update(personLeaves).set({ reminderSentAt: now }).where(eq(personLeaves.id, row.id))
        } catch (err) {
            console.error(`Leave reminder failed for ${row.id}:`, err)
        }
    }
}

export const startLeaveReminders = () => {
    scheduleJob("leave-reminders", "*/15 * * * *", 15, () => remindPendingLeave())
}
