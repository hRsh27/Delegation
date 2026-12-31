import { describe, expect, it } from "vitest"
import { canReopenItem, describeItemChange } from "./checklistInstanceShared.js"

describe("canReopenItem", () => {
    it("lets the filler take back a not applicable answer", () => {
        expect(canReopenItem({ isNotApplicable: true }, { role: "USER" })).toBe(true)
    })

    it("lets whoever the run is assigned to change any answer until they submit it", () => {
        const draft = { verificationStatus: "NOT_SUBMITTED", assigneeIds: ["u1"] }
        expect(canReopenItem({ isNotApplicable: false }, { role: "USER", sub: "u1" }, draft)).toBe(true)
        expect(canReopenItem({ isNotApplicable: false }, { role: "USER", sub: "u2" }, draft)).toBe(false)
        expect(canReopenItem({ isNotApplicable: false }, { role: "USER", sub: "u1" }, { ...draft, verificationStatus: "PENDING_APPROVAL" })).toBe(false)
        expect(canReopenItem({ isNotApplicable: false }, { role: "USER", sub: "u1" }, { ...draft, verificationStatus: "REJECTED" })).toBe(false)
    })

    it("lets a PC change an audit's answers until it is sent in, and never a checklist's", () => {
        const audit = { verificationStatus: "NOT_SUBMITTED", scoringMode: "POINTS", assigneeIds: ["u1"] }
        const pc = { role: "PC", sub: "pc1" } as const
        expect(canReopenItem({ isNotApplicable: false }, pc, audit)).toBe(true)
        expect(canReopenItem({ isNotApplicable: false }, pc, { ...audit, verificationStatus: "APPROVED" })).toBe(false)
        expect(canReopenItem({ isNotApplicable: false }, pc, { ...audit, scoringMode: "RULE" })).toBe(false)
    })

    it("keeps any other done step locked for everyone but an admin", () => {
        expect(canReopenItem({ isNotApplicable: false }, { role: "USER" })).toBe(false)
        expect(canReopenItem({ isNotApplicable: false }, { role: "PC" })).toBe(false)
        expect(canReopenItem({ isNotApplicable: false }, { role: "ADMIN" })).toBe(true)
    })
})

describe("describeItemChange for not applicable", () => {
    it("names taking it back", () => {
        expect(describeItemChange("REOPEN", { isNotApplicable: true }, { isNotApplicable: false })).toBe("Took back not applicable")
        expect(describeItemChange("REOPEN", { isNotApplicable: false }, {})).toBe("Reopened")
    })

    it("says an answer replaced not applicable", () => {
        expect(describeItemChange("UPDATE", { isNotApplicable: true }, { booleanAnswer: "YES" })).toBe("Answered Yes (was not applicable)")
        expect(describeItemChange("UPDATE", { booleanAnswer: "NO" }, { booleanAnswer: "YES" })).toBe("Answered Yes (was No)")
    })
})
