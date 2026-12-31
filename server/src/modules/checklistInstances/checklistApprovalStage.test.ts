import { describe, expect, it } from "vitest"
import { canDecideAt, stageOf } from "./checklistApprovalStage.js"

const head = { asHead: true, asFinal: false }
const pc = { asHead: false, asFinal: true }
const nobody = { asHead: false, asFinal: false }

describe("checklist approval stages", () => {
    it("lets the head decide while it is with them", () => {
        expect(canDecideAt("HOD", head)).toBe(true)
    })

    it("lets PC or Admin decide at either stage, so a run is never stuck with a head", () => {
        expect(canDecideAt("HOD", pc)).toBe(true)
        expect(canDecideAt("PC", pc)).toBe(true)
    })

    it("keeps a head out of a run that waits for PC", () => {
        expect(canDecideAt("PC", head)).toBe(false)
    })

    it("refuses anyone without authority", () => {
        expect(canDecideAt("HOD", nobody)).toBe(false)
    })

    it("treats an older run with no stage as waiting for PC", () => {
        expect(stageOf({ approvalStage: null })).toBe("PC")
    })
})
