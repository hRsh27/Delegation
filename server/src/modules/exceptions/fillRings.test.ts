import { describe, expect, it } from "vitest"
import { ringStateOf, ringWindows, tallyRings, type RingFact } from "./fillRings.js"

const fact = (over: Partial<RingFact>): RingFact => ({ userId: "u1", cadence: "DAILY", name: "Opening", dueOn: "2026-12-30", state: "filled", ...over })

describe("fill rings", () => {
    it("covers the day and the week, month and quarter around it", () => {
        expect(ringWindows("2026-12-30")).toEqual({
            DAILY: { from: "2026-12-30", to: "2026-12-30" },
            WEEKLY: { from: "2026-12-28", to: "2027-01-03" },
            MONTHLY: { from: "2026-12-01", to: "2026-12-31" },
            QUARTERLY: { from: "2026-10-01", to: "2026-12-31" },
        })
    })

    it("reads a run that is unfinished past its deadline as missed, even when it was sent in", () => {
        expect(ringStateOf({ missed: true, filled: true })).toBe("missed")
        expect(ringStateOf({ missed: false, filled: true })).toBe("filled")
        expect(ringStateOf({ missed: false, filled: false })).toBe("pending")
    })

    it("shows a person who filled the weekly checklist but missed the daily one", () => {
        const rings = tallyRings([
            fact({ cadence: "WEEKLY" }),
            fact({ state: "missed" }),
            fact({ cadence: "MONTHLY", name: "Stock count", dueOn: "2026-12-31", state: "pending" }),
        ]).get("u1")!
        expect(rings.WEEKLY).toMatchObject({ filled: 1, missed: 0, pending: 0, waiting: [] })
        expect(rings.DAILY).toMatchObject({ filled: 0, missed: 1 })
        expect(rings.MONTHLY.waiting).toEqual([{ name: "Stock count", dueOn: "2026-12-31", state: "pending" }])
        expect(rings.QUARTERLY).toEqual({ filled: 0, missed: 0, pending: 0, waiting: [] })
    })

    it("lists missed checklists before the ones still open", () => {
        const rings = tallyRings([
            fact({ name: "B", dueOn: "2026-12-29", state: "pending" }),
            fact({ name: "A", dueOn: "2026-12-30", state: "missed" }),
        ]).get("u1")!
        expect(rings.DAILY.waiting.map((w) => w.name)).toEqual(["A", "B"])
    })
})
