import type { DayCell } from "./attention.service.js"

/** One whole-exhibition run a person is on: the same checklist for every day from `start` to `lastDay`. */
export type ExhibitionRunSpan = { start: string; lastDay: string; filled: boolean; missed: boolean }

/** What a person's exhibition checklists mean for the day-by-day grid. */
export type PersonExhibitions = {
    /** Every checklist this person has in the window is an exhibition checklist. */
    only: boolean
    ranges: { start: string; end: string }[]
    runs: ExhibitionRunSpan[]
}

type Range = { start: string; end: string }

/**
 * `pairs` are the checklists each person has runs of in the window, `rangesByDefinition` the exhibition dates of the
 * exhibition checklists among them, and `spans` their whole-exhibition runs (more than one day long).
 */
export const groupPersonExhibitions = (
    pairs: readonly { userId: string; definitionId: string }[],
    rangesByDefinition: ReadonlyMap<string, readonly Range[]>,
    spans: readonly ({ userId: string; definitionId: string } & ExhibitionRunSpan)[],
): Map<string, PersonExhibitions> => {
    const defsByUser = new Map<string, Set<string>>()
    for (const p of pairs) {
        const set = defsByUser.get(p.userId) ?? new Set<string>()
        set.add(p.definitionId)
        defsByUser.set(p.userId, set)
    }
    const out = new Map<string, PersonExhibitions>()
    for (const [userId, defs] of defsByUser) {
        const rosterDefs = [...defs].filter((id) => rangesByDefinition.get(id)?.length)
        if (!rosterDefs.length) continue
        const ranges = new Map<string, Range>()
        for (const id of rosterDefs) for (const r of rangesByDefinition.get(id) ?? []) ranges.set(`${r.start}|${r.end}`, { start: r.start, end: r.end })
        out.set(userId, {
            only: rosterDefs.length === defs.size,
            ranges: [...ranges.values()],
            runs: spans
                .filter((s) => s.userId === userId && rangesByDefinition.get(s.definitionId)?.length && s.lastDay > s.start)
                .map(({ start, lastDay, filled, missed }) => ({ start, lastDay, filled, missed })),
        })
    }
    return out
}

/**
 * The day's cell once exhibitions are taken into account. A day that already has runs keeps its cell. Otherwise a
 * whole-exhibition run shows on each of its days up to today, and for someone who only has exhibition checklists a day
 * between exhibitions is a dash.
 */
export const withExhibitionDay = (cell: DayCell, today: string, info: PersonExhibitions | undefined): DayCell => {
    if (!info || cell.total > 0) return cell
    const date = cell.date
    const run = date <= today ? info.runs.find((r) => r.start <= date && date <= r.lastDay) : undefined
    if (run) {
        const state = run.filled ? "done" : run.missed ? "missed" : "open"
        return { date, state, total: 1, missed: run.missed ? 1 : 0, done: run.filled ? 1 : 0 }
    }
    if (info.only && !info.ranges.some((r) => date >= r.start && date <= r.end)) return { date, state: "noExhibition", total: 0, missed: 0, done: 0 }
    return cell
}
