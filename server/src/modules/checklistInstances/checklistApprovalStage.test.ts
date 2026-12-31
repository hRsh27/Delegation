import { describe, expect, it } from "vitest"
import { canDecideAt, stageOf } from "./checklistApprovalStage.js"

const nobody = { asHead: false, asPc: false, asFinal: false }
const head = { ...nobody, asHead: true }
const pc = { ...nobody, asPc: true }
const admin = { ...nobody, asFinal: true }

describe("checklist approval stages", () => {
    it("lets the head decide while it is with them", () => {
        expect(canDecideAt("HOD", head)).toBe(true)
    })

    it("lets a PC decide only what is not with a head", () => {
        expect(canDecideAt("HOD", pc)).toBe(false)
        expect(canDecideAt("PC", pc)).toBe(true)
    })

    it("lets an admin decide at either stage", () => {
        expect(canDecideAt("HOD", admin)).toBe(true)
        expect(canDecideAt("PC", admin)).toBe(true)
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
