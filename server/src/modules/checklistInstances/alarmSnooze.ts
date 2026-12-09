export const DUE_ALARM_HOUR = 10

export type AlarmKind = "CLOSING" | "DUE"

export const SNOOZE_CHOICES = ["10m", "30m", "2h", "tomorrow"] as const
export type SnoozeChoice = (typeof SNOOZE_CHOICES)[number]

export const SNOOZE_CHOICES_BY_KIND: Record<AlarmKind, readonly SnoozeChoice[]> = {
    CLOSING: ["10m", "30m"],
    DUE: ["30m", "2h", "tomorrow"],
}

const MINUTE_MS = 60_000
const DAY_MS = 24 * 60 * MINUTE_MS

const nextOrgDayAt = (nowMs: number, hour: number, offsetMinutes: number): number => {
    const offsetMs = offsetMinutes * MINUTE_MS
    const localDayStart = Math.floor((nowMs + offsetMs) / DAY_MS) * DAY_MS
    return localDayStart + DAY_MS + hour * 60 * MINUTE_MS - offsetMs
}

const SNOOZE_UNTIL: Record<SnoozeChoice, (nowMs: number, offsetMinutes: number) => number> = {
    "10m": (nowMs) => nowMs + 10 * MINUTE_MS,
    "30m": (nowMs) => nowMs + 30 * MINUTE_MS,
    "2h": (nowMs) => nowMs + 120 * MINUTE_MS,
    tomorrow: (nowMs, offsetMinutes) => nextOrgDayAt(nowMs, DUE_ALARM_HOUR, offsetMinutes),
}

export const snoozeUntil = (choice: SnoozeChoice, nowMs: number, offsetMinutes: number): Date =>
    new Date(SNOOZE_UNTIL[choice](nowMs, offsetMinutes))
