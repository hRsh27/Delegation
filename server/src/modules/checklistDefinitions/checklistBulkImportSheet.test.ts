import { describe, expect, it } from "vitest"
import { hasQuestionColumn } from "./checklistBulkImport.service.js"

describe("hasQuestionColumn", () => {
    it("spots a Create checklists sheet by its filled Question column", () => {
        expect(hasQuestionColumn([{ "Checklist Name": "Accounts Head - Daily", Question: "Vouchers Authorisation", Person: "Arun" }])).toBe(true)
        expect(hasQuestionColumn([{ " questions ": "Fund Position" }])).toBe(true)
    })

    it("leaves assignment sheets alone", () => {
        expect(hasQuestionColumn([{ Checklist: "Opening", Store: "Solan", Person: "Arun" }])).toBe(false)
        expect(hasQuestionColumn([{ Checklist: "Opening", Question: "  " }])).toBe(false)
    })
})
