import { isAdminOrPc } from "../../utils/roles.js"

export type LeaveActor = { sub: string; role: string; departmentId: string | null }
export type LeaveTarget = { id: string; role: string; departmentId: string | null; isActive: boolean }

export const MAX_LEAVE_DAYS = 90
export const MAX_BACKDATE_DAYS = 14
// Staff and HODs can ask for up to a week back; the two-step approval still decides it.
const MAX_STAFF_BACKDATE_DAYS = 7

export const backdateLimitFor = (role: string): number => (isAdminOrPc(role) ? MAX_BACKDATE_DAYS : MAX_STAFF_BACKDATE_DAYS)

const DAY_MS = 86_400_000

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00.000Z`) / DAY_MS

export const eachDay = (from: string, to: string): string[] => {
    const days: string[] = []
    for (let n = dayNumber(from); n <= dayNumber(to); n += 1) days.push(new Date(n * DAY_MS).toISOString().slice(0, 10))
    return days
}

export const rangesOverlap = (a: { startDate: string; endDate: string }, b: { startDate: string; endDate: string }): boolean =>
    a.startDate <= b.endDate && b.startDate <= a.endDate

export const rangeProblem = (from: string, to: string, today: string, actorRole: string): string | null => {
    if (from > to) return "The last day can't be before the first day."
    if (eachDay(from, to).length > MAX_LEAVE_DAYS) return `Leave can be at most ${MAX_LEAVE_DAYS} days at a time.`
    const backdate = backdateLimitFor(actorRole)
    if (dayNumber(today) - dayNumber(from) > backdate) {
        return isAdminOrPc(actorRole) ? `Leave can only be added for the last ${backdate} days or later.` : `You can add leave for the last ${backdate} days or later. Ask PC or Admin for older days.`
    }
    return null
}

export type LeaveStatus = "PENDING" | "PENDING_FINAL" | "APPROVED" | "DECLINED"
export type LeaveScope = "all" | "department" | "own"

export const leaveScopeFor = (role: string): LeaveScope =>
    role === "ADMIN" || role === "PC" || role === "OWNER" ? "all" : role === "MANAGER" || role === "SENIOR" ? "department" : "own"

export const canAskForOwnLeave = (actor: LeaveActor, target: LeaveTarget): boolean =>
    target.id === actor.sub && target.isActive && actor.role !== "OWNER"

export const isAwaitingDecision = (status: LeaveStatus): boolean => status === "PENDING" || status === "PENDING_FINAL"

// Two steps: the HOD approves first (PENDING -> PENDING_FINAL), then PC or Admin gives the final approval.
// PC and Admin can also approve a PENDING request outright, e.g. when the department has no HOD.
export const approvedStatusFor = (role: string): LeaveStatus => (isAdminOrPc(role) ? "APPROVED" : "PENDING_FINAL")

export const statusForNewLeave = (actor: LeaveActor, target: LeaveTarget): LeaveStatus => {
    if (isAdminOrPc(actor.role)) return "APPROVED"
    return target.id === actor.sub ? "PENDING" : "PENDING_FINAL"
}

export const canDecideLeave = (actor: LeaveActor, target: LeaveTarget, status: LeaveStatus): boolean =>
    target.id !== actor.sub && canManageLeave(actor, target) && (status === "PENDING" || (status === "PENDING_FINAL" && isAdminOrPc(actor.role)))

export const canRemoveLeave = (actor: LeaveActor, target: LeaveTarget, leave: { status: LeaveStatus; startDate: string }, today: string): boolean =>
    canManageLeave(actor, target) || (target.id === actor.sub && actor.role !== "OWNER" && (leave.status !== "APPROVED" || leave.startDate > today))

export const canManageLeave = (actor: LeaveActor, target: LeaveTarget): boolean => {
    if (!target.isActive || target.role === "OWNER") return false
    if (actor.role === "ADMIN" || actor.role === "PC") return true
    if (actor.role !== "MANAGER" && actor.role !== "SENIOR") return false
    if (target.id === actor.sub) return false
    if (target.role === "ADMIN" || target.role === "PC") return false
    return !!actor.departmentId && actor.departmentId === target.departmentId
}

const HOUR_MS = 3_600_000
export const LEAVE_REMINDER_FIRST_HOURS = 4
export const LEAVE_REMINDER_REPEAT_HOURS = 24
// Org-local hours when reminders may go out, so nobody is woken at night.
export const LEAVE_REMINDER_FROM_HOUR = 9
export const LEAVE_REMINDER_UNTIL_HOUR = 21

type Waiting = { status: LeaveStatus; createdAt: Date; hodApprovedAt: Date | null }

/** When the current approval step started waiting. */
export const waitingSinceOf = (leave: Waiting): Date => (leave.status === "PENDING_FINAL" ? leave.hodApprovedAt ?? leave.createdAt : leave.createdAt)

/** First reminder after 4 hours on a step, then one a day until someone decides. A new step starts the count again. */
export const leaveReminderDue = (leave: Waiting & { reminderSentAt: Date | null }, now: Date): boolean => {
    if (!isAwaitingDecision(leave.status)) return false
    const since = waitingSinceOf(leave)
    const sentThisStep = !!leave.reminderSentAt && leave.reminderSentAt >= since
    const from = sentThisStep ? leave.reminderSentAt! : since
    const gapHours = sentThisStep ? LEAVE_REMINDER_REPEAT_HOURS : LEAVE_REMINDER_FIRST_HOURS
    return now.getTime() - from.getTime() >= gapHours * HOUR_MS
}

/** A HOD who has ignored a request for a day is chased together with PC and Admin. */
export const leaveEscalationDue = (leave: Waiting, now: Date): boolean =>
    leave.status === "PENDING" && now.getTime() - leave.createdAt.getTime() >= LEAVE_REMINDER_REPEAT_HOURS * HOUR_MS
