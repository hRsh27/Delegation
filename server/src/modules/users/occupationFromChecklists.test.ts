import { describe, expect, it } from "vitest"
import { occupationFromChecklists } from "./occupationFromChecklists.js"

describe("occupationFromChecklists", () => {
    it.each([
        ["Housekeeping Checklist Asha Morning", "Housekeeping"],
        ["Security Guard Checklist Rohru", "Security"],
        ["GRE Store Readiness Checklist", "GRE"],
        ["Sale Assistant Opening CL · Asha", "Sales"],
        ["Cashier Closing CL", "Cashier"],
        ["Billing Daily Checklist", "Billing Executive"],
        ["Accounts Head - Weekly (Tuesday)", "Accounts Head"],
        ["Accounts Executive Daily Checklist", "Accounts Executive"],
        ["IT Hardware Checklist", "IT"],
        ["Qc Checklist Ravi", "QC"],
    ])("reads %s as %s", (checklist, occupation) => {
        expect(occupationFromChecklists([checklist], [])).toBe(occupation)
    })

    it("says nothing for checklists anyone may fill", () => {
        expect(occupationFromChecklists(["Store Opening Checklist for all Store", "Daily Checklist (Asha)", "Agreement check: do it today"], [])).toBeNull()
    })

    it("follows most of a person's checklists", () => {
        expect(occupationFromChecklists(["Cashier Morning CL", "Housekeeping Morning", "Housekeeping Evening"], [])).toBe("Housekeeping")
    })

    it("uses the occupations already in use, the closest one first", () => {
        expect(occupationFromChecklists(["Security Guard Checklist"], ["Security", "Security Guard"])).toBe("Security Guard")
        expect(occupationFromChecklists(["Tailor daily checklist"], ["Tailor"])).toBe("Tailor")
        expect(occupationFromChecklists(["Sale Assistant Opening"], ["SALES"])).toBe("SALES")
    })
})
