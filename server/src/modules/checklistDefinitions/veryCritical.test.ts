import { expect, it } from "vitest"
import { startsVeryCritical } from "./veryCritical.js"

it("starts store and shutter checklists as very critical, and no others", () => {
    for (const name of ["Shutter Opening Key Checklist", "Store Closing Checklist for All Stores", "GRE Store Readiness Checklist"]) expect(startsVeryCritical(name, "RULE")).toBe(true)
    for (const name of ["Cashier Morning CL", "Housekeeping Checklist", "Restore backups"]) expect(startsVeryCritical(name, undefined)).toBe(false)
    expect(startsVeryCritical("Store audit", "POINTS")).toBe(false)
})
