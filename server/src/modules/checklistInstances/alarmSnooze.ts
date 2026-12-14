import { clockParts } from "../../utils/clock.js"
import { isTimedRecurrence } from "../checklistDefinitions/lateWindow.js"

/** The most alarm times an admin can set for one day. */
export const MAX_ALARM_TIMES = 4

/**
 * How long after a set time its ring may still go out, so a late job run or a restart doesn't skip it, but an alarm
 * never rings hours after its time.
 */
export const ALARM_SLOT_GRACE_MINUTES = 45

export type AlarmKind = "CLOSING" | "DUE"

/** Daily and one-time runs ring before they close; dated runs (weekly and longer) ring on their due day. */
export const alarmKindOf = (recurrence: string): AlarmKind => (isTimedRecurrence(recurrence) ? "CLOSING" : "DUE")

export const SNOOZE_CHOICES = ["10m", "30m", "2h", "tomorrow"] as const
export type SnoozeChoice = (typeof SNOOZE_CHOICES)[number]

export const SNOOZE_CHOICES_BY_KIND: Record<AlarmKind, readonly SnoozeChoice[]> = {
    CLOSING: ["10m", "30m"],
    DUE: ["30m", "2h", "tomorrow"],
}

const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

/** When alarms ring: the set times as org-local "HH:MM", earliest first, and the org's clock offset. */
export type AlarmClock = { times: readonly string[]; offsetMinutes: number }

const timeMs = (time: string) => {
    const [hour, minute] = clockParts(time)
    return (hour * 60 + minute) * MINUTE_MS
}

/** The latest set alarm time at or before now, in ms. Before today's first one, that is yesterday's last one. */
export const latestAlarmSlot = (nowMs: number, { times, offsetMinutes }: AlarmClock): number => {
    const offsetMs = offsetMinutes * MINUTE_MS
    const todayStart = Math.floor((nowMs + offsetMs) / DAY_MS) * DAY_MS - offsetMs
    const slots = [todayStart - DAY_MS, todayStart].flatMap((dayStart) => times.map((time) => dayStart + timeMs(time)))
    return Math.max(...slots.filter((at) => at <= nowMs))
}

/** "Until tomorrow" snoozes to the first alarm time of the next day. */
const firstAlarmTomorrow = (nowMs: number, { times, offsetMinutes }: AlarmClock): number => {
    const offsetMs = offsetMinutes * MINUTE_MS
    const localDayStart = Math.floor((nowMs + offsetMs) / DAY_MS) * DAY_MS
    return localDayStart + DAY_MS + Math.min(...times.map(timeMs)) - offsetMs
}

const SNOOZE_UNTIL: Record<SnoozeChoice, (nowMs: number, clock: AlarmClock) => number> = {
    "10m": (nowMs) => nowMs + 10 * MINUTE_MS,
    "30m": (nowMs) => nowMs + 30 * MINUTE_MS,
    "2h": (nowMs) => nowMs + 120 * MINUTE_MS,
    tomorrow: firstAlarmTomorrow,
}

export const snoozeUntil = (choice: SnoozeChoice, nowMs: number, clock: AlarmClock): Date =>
    new Date(SNOOZE_UNTIL[choice](nowMs, clock))

/**
 * A snooze may not outlast the longest one offered for the alarm, so a "closes in 30 min" alarm can't be put off
 * past its closing time. Shorter ones are fine: an older phone may still send "10m" for a due-day alarm.
 */
export const snoozeFits = (kind: AlarmKind, choice: SnoozeChoice, nowMs: number, clock: AlarmClock): boolean =>
    snoozeUntil(choice, nowMs, clock).getTime()
    <= Math.max(...SNOOZE_CHOICES_BY_KIND[kind].map((c) => snoozeUntil(c, nowMs, clock).getTime()))
