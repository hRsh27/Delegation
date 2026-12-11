import { describe, expect, it } from "vitest"
import { CADENCE_RECURRENCES, parseCadence } from "./checklistCadence.js"

describe("checklist cadence tabs", () => {
    it("reads only the four known tabs", () => {
        expect(parseCadence("WEEKLY")).toBe("WEEKLY")
        expect(parseCadence("weekly")).toBeUndefined()
        expect(parseCadence("YEARLY")).toBeUndefined()
        expect(parseCadence(undefined)).toBeUndefined()
        expect(parseCadence(["DAILY"])).toBeUndefined()
    })

    it("puts twice-weekly under Weekly and twice-monthly under Monthly", () => {
        expect(CADENCE_RECURRENCES.WEEKLY).toEqual(["WEEKLY", "TWICE_WEEKLY"])
        expect(CADENCE_RECURRENCES.MONTHLY).toEqual(["MONTHLY", "TWICE_MONTHLY"])
        expect(CADENCE_RECURRENCES.DAILY).toEqual(["DAILY"])
        expect(CADENCE_RECURRENCES.QUARTERLY).toEqual(["QUARTERLY"])
    })
})
