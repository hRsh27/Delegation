import { describe, expect, it } from "vitest"
import { exhibitionSpan, planExhibitionRuns, type PlanRun } from "./exhibitionRunPlan.js"

const day = (key: string) => new Date(`${key}T00:00:00.000Z`)
const next = (key: string) => new Date(day(key).getTime() + 86_400_000)

const run = (over: Partial<PlanRun> & { id: string; periodKey: string }): PlanRun => ({
    storeId: "s1",
    scopeKey: "",
    periodStart: day(over.periodKey),
    periodEnd: next(over.periodKey),
    deleted: false,
    hasProgress: false,
    ...over,
})

const EXPO = { start: "2026-12-08", end: "2026-12-11" }
const NOW = day("2026-12-09").getTime() + 10 * 3_600_000

describe("planExhibitionRuns", () => {
    it("folds the started daily run into the exhibition and recycles the untouched days", () => {
        const plan = planExhibitionRuns([EXPO], [
            run({ id: "d8", periodKey: "2026-12-08", periodEnd: next("2026-12-08") }),
            run({ id: "d9", periodKey: "2026-12-09", hasProgress: true }),
        ], NOW)
        // d8 is keyed by the exhibition's first day, so it is the exhibition run: it is stretched, not recycled.
        expect(plan.respan).toEqual([{ id: "d8", range: EXPO }])
        expect(plan.recycle).toEqual([])
        expect(plan.rekey).toEqual([])
    })

    it("re-keys the latest started day when no exhibition run exists", () => {
        const plan = planExhibitionRuns([{ start: "2026-12-07", end: "2026-12-11" }], [
            run({ id: "d8", periodKey: "2026-12-08", hasProgress: true }),
            run({ id: "d9", periodKey: "2026-12-09", hasProgress: true }),
            run({ id: "d10", periodKey: "2026-12-10" }),
        ], NOW)
        expect(plan.rekey.map((r) => r.id)).toEqual(["d9"])
        expect(plan.recycle).toEqual(["d10"])
    })

    it("keeps the latest day as the exhibition run when none was started, so the exhibition is not left without one", () => {
        const plan = planExhibitionRuns([{ start: "2026-11-01", end: "2026-11-04" }], [
            run({ id: "n2", periodKey: "2026-11-02" }),
            run({ id: "n3", periodKey: "2026-11-03" }),
            run({ id: "n4", periodKey: "2026-11-04" }),
        ], NOW)
        expect(plan.rekey.map((r) => r.id)).toEqual(["n4"])
        expect(plan.recycle.sort()).toEqual(["n2", "n3"])
    })

    it("does not re-key when the exhibition already has its run, even a recycled one", () => {
        const plan = planExhibitionRuns([EXPO], [
            run({ id: "x", periodKey: "2026-12-08", periodEnd: exhibitionSpan(EXPO).periodEnd, deleted: true }),
            run({ id: "d9", periodKey: "2026-12-09", hasProgress: true }),
        ], NOW)
        expect(plan.rekey).toEqual([])
        expect(plan.recycle).toEqual([])
    })

    it("keeps each store and scope apart", () => {
        const plan = planExhibitionRuns([{ start: "2026-12-07", end: "2026-12-11" }], [
            run({ id: "a", periodKey: "2026-12-09", storeId: "s1", hasProgress: true }),
            run({ id: "b", periodKey: "2026-12-09", storeId: "s2", hasProgress: true }),
        ], NOW)
        expect(plan.rekey.map((r) => r.id).sort()).toEqual(["a", "b"])
    })

    it("shortens a live exhibition run when its last day moves earlier", () => {
        const plan = planExhibitionRuns([{ start: "2026-12-08", end: "2026-12-08" }], [
            run({ id: "x", periodKey: "2026-12-08", periodEnd: exhibitionSpan(EXPO).periodEnd }),
        ], NOW)
        expect(plan.respan).toEqual([{ id: "x", range: { start: "2026-12-08", end: "2026-12-08" } }])
    })

    it("leaves settled history and runs outside every exhibition alone", () => {
        const plan = planExhibitionRuns([{ start: "2026-11-01", end: "2026-11-03" }, EXPO], [
            run({ id: "old", periodKey: "2026-11-01", periodEnd: next("2026-11-05") }),
            run({ id: "gap", periodKey: "2026-12-05" }),
            run({ id: "ok", periodKey: "2026-12-08", periodEnd: exhibitionSpan(EXPO).periodEnd }),
        ], NOW)
        expect(plan).toEqual({ rekey: [], recycle: [], respan: [] })
    })

    it("does nothing without a roster", () => {
        expect(planExhibitionRuns([], [run({ id: "d9", periodKey: "2026-12-09" })], NOW)).toEqual({ rekey: [], recycle: [], respan: [] })
    })
})
