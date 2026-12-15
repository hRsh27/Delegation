import { describe, expect, it } from "vitest"
import { isIdleHolidayRun, type OffDayRules } from "./offDayRules.js"

const rules = (holidayDates: string[] = []): OffDayRules => ({ holidayDates: new Set(holidayDates), extras: [] })
const anna = { id: "anna", departmentId: "accounts", storeId: "solan" }

describe("Sunday is left out of a daily checklist's score, holiday or not", () => {
    // 2026-12-13 is a Sunday; 2026-12-14 is a Monday.
    it("leaves out an unfinished Sunday run even with no holiday on record", () => {
        expect(isIdleHolidayRun(rules(), { date: "2026-12-13", recurrence: "DAILY", complete: false, storeId: "solan" }, [anna])).toBe(true)
    })

    it("still leaves out a Sunday that is also a registered holiday", () => {
        expect(isIdleHolidayRun(rules(["2026-12-13"]), { date: "2026-12-13", recurrence: "DAILY", complete: false, storeId: "solan" }, [anna])).toBe(true)
    })

    it("counts an ordinary weekday with no holiday on record", () => {
        expect(isIdleHolidayRun(rules(), { date: "2026-12-14", recurrence: "DAILY", complete: false, storeId: "solan" }, [anna])).toBe(false)
    })

    it("still leaves out a weekday that is a registered holiday", () => {
        expect(isIdleHolidayRun(rules(["2026-12-14"]), { date: "2026-12-14", recurrence: "DAILY", complete: false, storeId: "solan" }, [anna])).toBe(true)
    })

    it("never leaves out a finished Sunday run", () => {
        expect(isIdleHolidayRun(rules(), { date: "2026-12-13", recurrence: "DAILY", complete: true, storeId: "solan" }, [anna])).toBe(false)
    })

    it("never applies to a one-time checklist, Sunday or not", () => {
        expect(isIdleHolidayRun(rules(), { date: "2026-12-13", recurrence: "ONE_TIME", complete: false, storeId: "solan" }, [anna])).toBe(false)
    })
})
