import { describe, expect, it } from "vitest"
import { SNOOZE_CHOICES_BY_KIND, snoozeUntil } from "./alarmSnooze.js"

const IST = 330
const utc = (iso: string) => Date.parse(`${iso}Z`)

describe("alarm snooze", () => {
    it("adds 30 minutes or 2 hours", () => {
        expect(snoozeUntil("30m", utc("2027-01-07T05:00:00"), IST).toISOString()).toBe("2027-01-07T05:30:00.000Z")
        expect(snoozeUntil("2h", utc("2027-01-07T05:00:00"), IST).toISOString()).toBe("2027-01-07T07:00:00.000Z")
    })

    it("waits until 10 AM the next local day for until tomorrow", () => {
        expect(snoozeUntil("tomorrow", utc("2027-01-07T05:00:00"), IST).toISOString()).toBe("2027-01-08T04:30:00.000Z")
        expect(snoozeUntil("tomorrow", utc("2027-01-07T19:00:00"), IST).toISOString()).toBe("2027-01-09T04:30:00.000Z")
    })

    it("offers the long snoozes only on due-day alarms", () => {
        expect(SNOOZE_CHOICES_BY_KIND.DUE).toEqual(["30m", "2h", "tomorrow"])
        expect(SNOOZE_CHOICES_BY_KIND.CLOSING).toEqual(["10m", "30m"])
    })
})
