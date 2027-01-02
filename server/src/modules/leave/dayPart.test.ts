import { describe, expect, it } from "vitest"
import { dayPartText, isInsideDayPart, joinDayParts } from "./dayPart.js"

const at = (opensTime: string | null, cutoffTime: string | null) => ({ opensTime, cutoffTime })
const SPLIT = "14:00"

describe("isInsideDayPart", () => {
    it("takes every checklist on a whole day off", () => {
        expect(isInsideDayPart(at("09:30", "18:30"), "FULL", SPLIT)).toBe(true)
    })
    it("takes a morning checklist in the first half only", () => {
        expect(isInsideDayPart(at("09:30", "11:00"), "FIRST_HALF", SPLIT)).toBe(true)
        expect(isInsideDayPart(at(null, "14:00"), "FIRST_HALF", SPLIT)).toBe(true)
        expect(isInsideDayPart(at("09:30", "11:00"), "SECOND_HALF", SPLIT)).toBe(false)
    })
    it("takes an evening checklist in the second half only, also past midnight", () => {
        expect(isInsideDayPart(at("19:00", "21:30"), "SECOND_HALF", SPLIT)).toBe(true)
        expect(isInsideDayPart(at("14:00", null), "SECOND_HALF", SPLIT)).toBe(true)
        expect(isInsideDayPart(at("21:00", "01:00"), "SECOND_HALF", SPLIT)).toBe(true)
        expect(isInsideDayPart(at("21:00", "01:00"), "FIRST_HALF", SPLIT)).toBe(false)
        expect(isInsideDayPart(at("19:00", "21:30"), "FIRST_HALF", SPLIT)).toBe(false)
    })
    it("keeps one that is also open in the half the person works", () => {
        for (const window of [at("09:30", "18:30"), at("13:00", "15:00"), at(null, null), at(null, "18:00"), at("09:00", null)]) {
            expect(isInsideDayPart(window, "FIRST_HALF", SPLIT)).toBe(false)
            expect(isInsideDayPart(window, "SECOND_HALF", SPLIT)).toBe(false)
        }
    })
})

it("joins two halves into a whole day", () => {
    expect(joinDayParts("FIRST_HALF", "SECOND_HALF")).toBe("FULL")
    expect(joinDayParts("FIRST_HALF", "FIRST_HALF")).toBe("FIRST_HALF")
    expect(joinDayParts(null, "SECOND_HALF")).toBe("SECOND_HALF")
    expect(joinDayParts(undefined, null)).toBeNull()
})

it("says which half in words", () => {
    expect(dayPartText("FULL", SPLIT)).toBeNull()
    expect(dayPartText("FIRST_HALF", SPLIT)).toMatch(/^first half, until 2/)
    expect(dayPartText("SECOND_HALF", SPLIT)).toMatch(/^second half, from 2/)
})
