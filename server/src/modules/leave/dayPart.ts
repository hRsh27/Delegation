import type { DAY_PARTS } from "../../db/schema/core.js"
import { formatClock, isOvernightWindow } from "../checklistDefinitions/lateWindow.js"

export type DayPart = (typeof DAY_PARTS)[number]

type DayWindow = { opensTime: string | null; cutoffTime: string | null }

export const isHalfDay = (part: DayPart): boolean => part !== "FULL"

/** Time off of both kinds on one day, such as a half-day holiday and half a day of leave. Two different halves make the whole day. */
export const joinDayParts = (a: DayPart | null | undefined, b: DayPart | null | undefined): DayPart | null => {
    if (!a || !b) return a ?? b ?? null
    return a === b ? a : "FULL"
}

/**
 * Whether a daily checklist has all of its time inside the part of the day that is off. One that is also open in the
 * other half stays, because it can still be filled there. Only its own hours count, never the late window after them.
 */
export const isInsideDayPart = ({ opensTime, cutoffTime }: DayWindow, part: DayPart, halfDayTime: string): boolean => {
    if (part === "FULL") return true
    if (part === "SECOND_HALF") return !!opensTime && opensTime >= halfDayTime
    return !!cutoffTime && !isOvernightWindow(opensTime, cutoffTime) && cutoffTime > (opensTime ?? "00:00") && cutoffTime <= halfDayTime
}

/** "first half, until 2:00 pm", or nothing for a whole day. */
export const dayPartText = (part: DayPart, halfDayTime: string): string | null => {
    if (part === "FULL") return null
    return part === "FIRST_HALF" ? `first half, until ${formatClock(halfDayTime)}` : `second half, from ${formatClock(halfDayTime)}`
}
