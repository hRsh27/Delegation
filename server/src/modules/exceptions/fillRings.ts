import { periodAround, type PeriodBucketKind } from "../checklistReports/reportPeriods.js"

export const RING_CADENCES = ["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY"] as const
export type RingCadence = (typeof RING_CADENCES)[number]
export type RingState = "filled" | "missed" | "pending"

/** One checklist one person has to fill in the period of its ring. */
export type RingFact = { userId: string; cadence: RingCadence; name: string; dueOn: string; state: RingState }
export type RingWaiting = { name: string; dueOn: string; state: Exclude<RingState, "filled"> }
export type Ring = { filled: number; missed: number; pending: number; waiting: RingWaiting[] }
export type RingWindow = { from: string; to: string }

const RING_PERIOD: Readonly<Record<RingCadence, PeriodBucketKind>> = { DAILY: "day", WEEKLY: "week", MONTHLY: "month", QUARTERLY: "quarter" }

/** What each ring covers on a day: the day itself, and the week, month and quarter around it. */
export const ringWindows = (on: string): Record<RingCadence, RingWindow> =>
    Object.fromEntries(RING_CADENCES.map((cadence) => [cadence, periodAround(RING_PERIOD[cadence], on)])) as Record<RingCadence, RingWindow>

/** Unfinished past its deadline is missed even when it was sent in, the same as in the day grid. */
export const ringStateOf = (run: { missed: boolean; filled: boolean }): RingState => (run.missed ? "missed" : run.filled ? "filled" : "pending")

const emptyRing = (): Ring => ({ filled: 0, missed: 0, pending: 0, waiting: [] })
const byUrgency = (a: RingWaiting, b: RingWaiting) =>
    Number(b.state === "missed") - Number(a.state === "missed") || a.dueOn.localeCompare(b.dueOn) || a.name.localeCompare(b.name)

/** Each person's four rings. Someone with nothing due in any of them is left out. */
export const tallyRings = (facts: readonly RingFact[]): Map<string, Record<RingCadence, Ring>> => {
    const people = new Map<string, Record<RingCadence, Ring>>()
    for (const { userId, cadence, name, dueOn, state } of facts) {
        let rings = people.get(userId)
        if (!rings) people.set(userId, (rings = { DAILY: emptyRing(), WEEKLY: emptyRing(), MONTHLY: emptyRing(), QUARTERLY: emptyRing() }))
        const ring = rings[cadence]
        ring[state] += 1
        if (state !== "filled") ring.waiting.push({ name, dueOn, state })
    }
    for (const rings of people.values()) for (const cadence of RING_CADENCES) rings[cadence].waiting.sort(byUrgency)
    return people
}
