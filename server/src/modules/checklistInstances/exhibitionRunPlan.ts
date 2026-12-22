/**
 * What to do with a roster checklist's runs so each exhibition has one run per store and scope.
 *
 * A checklist that used to repeat daily (or whose exhibition dates were edited) can hold runs that no longer match the
 * roster: daily runs inside an exhibition, or an exhibition run whose last day moved. This works out, without touching
 * the database, which runs to fold into the exhibition run, which untouched daily runs to recycle, and which exhibition
 * runs need their span updated.
 */

export type PlanRange = { start: string; end: string }

export type PlanRun = {
    id: string
    storeId: string
    scopeKey: string
    periodKey: string
    periodStart: Date
    periodEnd: Date
    deleted: boolean
    hasProgress: boolean
}

export type ExhibitionRunPlan = {
    /** The daily run that becomes the exhibition's one run, keeping its answers: the latest started, else the latest. */
    rekey: { id: string; range: PlanRange }[]
    /** Untouched daily runs inside an exhibition: sent to the recycle bin, so they can still be restored. */
    recycle: string[]
    /** Exhibition runs whose dates no longer match their exhibition. */
    respan: { id: string; range: PlanRange }[]
}

const DAY_MS = 24 * 60 * 60 * 1000

const dayKey = (date: Date) => date.toISOString().slice(0, 10)

/** The first day and the day after the last day, as stored on a run. */
export const exhibitionSpan = (range: PlanRange) => {
    const periodStart = new Date(`${range.start}T00:00:00.000Z`)
    const periodEnd = new Date(new Date(`${range.end}T00:00:00.000Z`).getTime() + DAY_MS)
    return { periodStart, periodEnd }
}

const rangeOf = (ranges: readonly PlanRange[], date: Date): PlanRange | undefined => {
    const day = dayKey(date)
    return ranges.find((r) => day >= r.start && day <= r.end)
}

/**
 * `localNowMs` is the org's wall clock in the same "local day as UTC" form runs are stored in. Settled history is left
 * alone: an exhibition run is re-spanned only while it is live, before or after the change.
 */
export const planExhibitionRuns = (ranges: readonly PlanRange[], runs: readonly PlanRun[], localNowMs: number): ExhibitionRunPlan => {
    const plan: ExhibitionRunPlan = { rekey: [], recycle: [], respan: [] }
    if (!ranges.length) return plan

    const exhibitionRunAt = new Set(runs.filter((r) => ranges.some((x) => x.start === r.periodKey)).map((r) => `${r.periodKey}|${r.storeId}|${r.scopeKey}`))
    const dailyGroups = new Map<string, { range: PlanRange; runs: PlanRun[] }>()

    for (const run of runs) {
        if (run.deleted) continue
        const range = rangeOf(ranges, run.periodStart)
        if (!range) continue

        if (run.periodKey === range.start) {
            const span = exhibitionSpan(range)
            const changed = run.periodStart.getTime() !== span.periodStart.getTime() || run.periodEnd.getTime() !== span.periodEnd.getTime()
            const live = run.periodEnd.getTime() > localNowMs || span.periodEnd.getTime() > localNowMs
            if (changed && live) plan.respan.push({ id: run.id, range })
            continue
        }

        const key = `${range.start}|${run.storeId}|${run.scopeKey}`
        const group = dailyGroups.get(key) ?? { range, runs: [] }
        group.runs.push(run)
        dailyGroups.set(key, group)
    }

    for (const [key, { range, runs: group }] of dailyGroups) {
        const newestFirst = [...group].sort((a, b) => b.periodStart.getTime() - a.periodStart.getTime())
        // The latest started day becomes the exhibition run; other started days keep their own answers as they are.
        // With none started, the latest untouched day does, so the exhibition still keeps its one run (and its record
        // as missed once it is over) instead of losing every run to the recycle bin.
        const keep = exhibitionRunAt.has(key) ? undefined : newestFirst.find((r) => r.hasProgress) ?? newestFirst[0]
        if (keep) plan.rekey.push({ id: keep.id, range })
        plan.recycle.push(...group.filter((r) => !r.hasProgress && r !== keep).map((r) => r.id))
    }

    return plan
}

/**
 * A report day that has no run of its own, on a roster checklist: "none" between exhibitions (shown as a dash, even on
 * a holiday), else the whole-exhibition runs that cover the day, so each exhibition day shows that same checklist.
 * Days after today stay empty: the checklist is not due on them yet.
 */
export const exhibitionDayCover = <R extends { periodStart: Date; periodEnd: Date }>(ranges: readonly PlanRange[], runs: readonly R[], day: string, today: string): "none" | R[] => {
    if (!ranges.some((r) => day >= r.start && day <= r.end)) return "none"
    if (day > today) return []
    return runs.filter((r) => dayKey(r.periodStart) < day && dayKey(r.periodEnd) > day)
}

export type DailyRunPlan = {
    shorten: string[]
    moveToToday: string[]
    remove: string[]
}

const runSlot = (run: Pick<PlanRun, "storeId" | "scopeKey">) => `${run.storeId}|${run.scopeKey}`

export const planDailyExhibitionRuns = (runs: readonly PlanRun[], today: string, localNowMs: number): DailyRunPlan => {
    const plan: DailyRunPlan = { shorten: [], moveToToday: [], remove: [] }
    const live = runs.filter((r) => !r.deleted)
    const todaysRun = new Map(live.filter((r) => r.periodKey === today).map((r) => [runSlot(r), r]))
    const spansDays = (r: PlanRun) => r.periodEnd.getTime() - r.periodStart.getTime() > DAY_MS

    for (const run of live) {
        if (!spansDays(run) || run.periodEnd.getTime() <= localNowMs || run.periodKey > today) continue
        if (run.periodKey === today) {
            plan.shorten.push(run.id)
            continue
        }
        if (!run.hasProgress) {
            plan.remove.push(run.id)
            continue
        }
        const current = todaysRun.get(runSlot(run))
        if (current?.hasProgress) {
            plan.shorten.push(run.id)
            continue
        }
        if (current) plan.remove.push(current.id)
        plan.moveToToday.push(run.id)
    }
    return plan
}
