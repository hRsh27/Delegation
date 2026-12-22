import { describe, expect, it } from "vitest"
import { groupPersonExhibitions, withExhibitionDay } from "./exhibitionDays.js"
import type { DayCell } from "./attention.service.js"

const empty = (date: string): DayCell => ({ date, state: "none", total: 0, missed: 0, done: 0 })
const ranges = new Map([["ex", [{ start: "2026-12-14", end: "2026-12-19" }]]])

describe("groupPersonExhibitions", () => {
    it("marks someone with only exhibition checklists, and someone with a mix", () => {
        const out = groupPersonExhibitions(
            [{ userId: "a", definitionId: "ex" }, { userId: "b", definitionId: "ex" }, { userId: "b", definitionId: "daily" }, { userId: "c", definitionId: "daily" }],
            ranges,
            [],
        )
        expect(out.get("a")?.only).toBe(true)
        expect(out.get("b")?.only).toBe(false)
        expect(out.has("c")).toBe(false)
    })

    it("keeps whole-exhibition runs, not one-day runs", () => {
        const out = groupPersonExhibitions([{ userId: "a", definitionId: "ex" }], ranges, [
            { userId: "a", definitionId: "ex", start: "2026-12-14", lastDay: "2026-12-19", filled: false, missed: false },
            { userId: "a", definitionId: "ex", start: "2026-12-15", lastDay: "2026-12-15", filled: false, missed: false },
        ])
        expect(out.get("a")?.runs).toHaveLength(1)
    })
})

describe("withExhibitionDay", () => {
    const only = { only: true, ranges: [{ start: "2026-12-14", end: "2026-12-19" }], runs: [] }

    it("shows a dash between exhibitions for someone with only exhibition checklists", () => {
        expect(withExhibitionDay(empty("2026-12-13"), "2026-12-16", only).state).toBe("noExhibition")
        expect(withExhibitionDay(empty("2026-12-20"), "2026-12-16", only).state).toBe("noExhibition")
    })

    it("leaves an exhibition day with nothing due as it is", () => {
        expect(withExhibitionDay(empty("2026-12-15"), "2026-12-16", only).state).toBe("none")
    })

    it("does not dash anyone who also has other checklists", () => {
        expect(withExhibitionDay(empty("2026-12-13"), "2026-12-16", { ...only, only: false }).state).toBe("none")
    })

    it("shows the whole-exhibition run on each of its days up to today", () => {
        const info = { ...only, runs: [{ start: "2026-12-14", lastDay: "2026-12-19", filled: false, missed: false }] }
        expect(withExhibitionDay(empty("2026-12-15"), "2026-12-16", info)).toMatchObject({ state: "open", total: 1 })
        expect(withExhibitionDay(empty("2026-12-17"), "2026-12-16", info).state).toBe("none")
        const done = { ...only, runs: [{ start: "2026-12-14", lastDay: "2026-12-19", filled: true, missed: false }] }
        expect(withExhibitionDay(empty("2026-12-14"), "2026-12-16", done).state).toBe("done")
    })

    it("keeps a day that already has runs", () => {
        const cell: DayCell = { date: "2026-12-13", state: "missed", total: 1, missed: 1, done: 0 }
        expect(withExhibitionDay(cell, "2026-12-16", only)).toBe(cell)
    })
})
