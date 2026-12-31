import { describe, expect, it } from "vitest"
import { autoApproveCutoff, autoApproveHoursFrom, autoApproveNote, taskApprovalReminderHours } from "./autoCloseRules.js"

describe("automatic approval of delegations", () => {
    it("waits the hours in the setting, and 0 turns it off", () => {
        expect(autoApproveHoursFrom(24)).toBe(24)
        expect(autoApproveHoursFrom(0)).toBeNull()
        expect(autoApproveHoursFrom(null)).toBeNull()
        expect(autoApproveHoursFrom(9999)).toBe(720)
        expect(autoApproveCutoff(new Date("2026-11-09T12:00:00.000Z"), 24).toISOString()).toBe("2026-11-08T12:00:00.000Z")
        expect(autoApproveNote(24)).toBe("Nobody answered within 24 hours.")
    })

    it("reminds the approver before it approves by itself", () => {
        expect(taskApprovalReminderHours(24)).toBe(12)
        expect(taskApprovalReminderHours(72)).toBe(24)
        expect(taskApprovalReminderHours(null)).toBe(24)
    })
})
