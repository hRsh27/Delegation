import { describe, expect, it } from "vitest"
import { exhibitionDayCover, exhibitionSpan, planDailyExhibitionRuns, planExhibitionRuns, type PlanRun } from "./exhibitionRunPlan.js"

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

describe("planDailyExhibitionRuns", () => {
    const TODAY = "2026-12-09"
    const whole = (over: Partial<PlanRun> & { id: string }) => run({ periodKey: EXPO.start, ...exhibitionSpan(EXPO), ...over })

    it("shrinks an exhibition run that starts today to today", () => {
        const plan = planDailyExhibitionRuns([whole({ id: "x", periodKey: TODAY, ...exhibitionSpan({ start: TODAY, end: EXPO.end }) })], TODAY, NOW)
        expect(plan).toEqual({ shorten: ["x"], moveToToday: [], remove: [] })
    })

    it("moves a started exhibition run to today and removes an untouched one", () => {
        const plan = planDailyExhibitionRuns([
            whole({ id: "started", hasProgress: true }),
            whole({ id: "untouched", storeId: "s2" }),
        ], TODAY, NOW)
        expect(plan).toEqual({ shorten: [], moveToToday: ["started"], remove: ["untouched"] })
    })

    it("removes today's untouched run when a started exhibition run takes its place", () => {
        const plan = planDailyExhibitionRuns([whole({ id: "started", hasProgress: true }), run({ id: "today", periodKey: TODAY })], TODAY, NOW)
        expect(plan).toEqual({ shorten: [], moveToToday: ["started"], remove: ["today"] })
    })

    it("keeps today's started run and closes the exhibition run on its first day", () => {
        const plan = planDailyExhibitionRuns([whole({ id: "started", hasProgress: true }), run({ id: "today", periodKey: TODAY, hasProgress: true })], TODAY, NOW)
        expect(plan).toEqual({ shorten: ["started"], moveToToday: [], remove: [] })
    })

    it("keeps each store and scope apart", () => {
        const plan = planDailyExhibitionRuns([
            whole({ id: "a", hasProgress: true }),
            run({ id: "other-store", periodKey: TODAY, storeId: "s2", hasProgress: true }),
            run({ id: "other-scope", periodKey: TODAY, scopeKey: "u1" }),
        ], TODAY, NOW)
        expect(plan).toEqual({ shorten: [], moveToToday: ["a"], remove: [] })
    })

    it("leaves daily runs, settled history, recycled runs and future exhibitions alone", () => {
        const past = { start: "2026-11-01", end: "2026-11-03" }
        const plan = planDailyExhibitionRuns([
            run({ id: "daily", periodKey: TODAY }),
            run({ id: "old", periodKey: past.start, ...exhibitionSpan(past), hasProgress: true }),
            whole({ id: "binned", deleted: true }),
            run({ id: "ahead", periodKey: "2026-12-12", ...exhibitionSpan({ start: "2026-12-12", end: "2026-12-14" }) }),
        ], TODAY, NOW)
        expect(plan).toEqual({ shorten: [], moveToToday: [], remove: [] })
    })
})

describe("exhibitionDayCover", () => {
    const ranges = [{ start: "2026-12-10", end: "2026-12-13" }]
    const whole = { id: "w", ...exhibitionSpan(ranges[0]!) }
    const fresh = { id: "d", periodStart: day("2026-12-11"), periodEnd: next("2026-12-11") }

    it("marks a day between exhibitions as none, so the report shows a dash", () => {
        expect(exhibitionDayCover(ranges, [whole], "2026-12-09", "2026-12-14")).toBe("none")
        expect(exhibitionDayCover(ranges, [whole], "2026-12-14", "2026-12-14")).toBe("none")
    })

    it("shows the whole-exhibition run on each later day of the exhibition", () => {
        expect(exhibitionDayCover(ranges, [whole], "2026-12-11", "2026-12-14")).toEqual([whole])
        expect(exhibitionDayCover(ranges, [whole], "2026-12-13", "2026-12-14")).toEqual([whole])
    })

    it("leaves days after today empty: not due yet", () => {
        expect(exhibitionDayCover(ranges, [whole], "2026-12-12", "2026-12-11")).toEqual([])
    })

    it("does not stretch a fresh-each-day run onto other days", () => {
        expect(exhibitionDayCover(ranges, [fresh], "2026-12-12", "2026-12-14")).toEqual([])
    })
})
