import { describe, expect, it } from "vitest"
import { canReopenItem, describeItemChange } from "./checklistInstanceShared.js"

describe("canReopenItem", () => {
    it("lets the filler take back a not applicable answer", () => {
        expect(canReopenItem({ isNotApplicable: true }, { role: "USER" })).toBe(true)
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
