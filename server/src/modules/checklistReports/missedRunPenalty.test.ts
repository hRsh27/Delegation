import { describe, expect, it, vi } from "vitest"

vi.mock("../../config/env.js", () => ({ env: { CHECKLIST_TIMEZONE_OFFSET_MINUTES: 330 } }))
vi.mock("../../config/db.js", () => ({ db: {} }))

const { missedRunPenalty } = await import("./checklistReport.service.js")

describe("missedRunPenalty", () => {
    it("charges every unanswered checkable question on a missed run, with critical ones counted twice", () => {
        expect(missedRunPenalty({ missed: true, complete: false, unansweredCount: 10, unansweredWeight: 12 }))
            .toEqual({ checks: 0, done: 0, na: 0, scored: 10, good: 0, wScored: 12, wGood: 0 })
    })

    it("charges nothing on a run that is still open or was filled", () => {
        expect(missedRunPenalty({ missed: false, complete: false, unansweredCount: 10, unansweredWeight: 10 })).toBeNull()
        expect(missedRunPenalty({ missed: true, complete: true, unansweredCount: 0, unansweredWeight: 0 })).toBeNull()
    })

    it("charges nothing when the missed run has no checkable questions", () => {
        expect(missedRunPenalty({ missed: true, complete: false, unansweredCount: 0, unansweredWeight: 0 })).toBeNull()
    })
})
