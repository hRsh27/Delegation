import { describe, expect, it } from "vitest"
import { canDecideAt, stageOf } from "./checklistApprovalStage.js"

const nobody = { asHead: false, asFinal: false }
const head = { ...nobody, asHead: true }
const adminOrPc = { ...nobody, asFinal: true }

describe("checklist approval stages", () => {
    it("lets the head decide while it is with them", () => {
        expect(canDecideAt("HOD", head)).toBe(true)
    })

    it("lets an admin or a PC decide at either stage", () => {
        expect(canDecideAt("HOD", adminOrPc)).toBe(true)
        expect(canDecideAt("PC", adminOrPc)).toBe(true)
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
