import { describe, expect, it } from "vitest"
import { updateSettingsSchema } from "./settings.validation.js"

const parse = (checklistAlarmTimes: unknown) => updateSettingsSchema.safeParse({ checklistAlarmTimes })

describe("checklist alarm times", () => {
    it("keeps the times in order, earliest first", () => {
        expect(parse(["16:00", "09:30"]).data?.checklistAlarmTimes).toEqual(["09:30", "16:00"])
    })

    it("needs one to four different times of day", () => {
        expect(parse([]).success).toBe(false)
        expect(parse(["09:00", "09:00"]).success).toBe(false)
        expect(parse(["08:00", "10:00", "12:00", "14:00", "16:00"]).success).toBe(false)
        expect(parse(["24:00"]).success).toBe(false)
        expect(parse(["9:00"]).success).toBe(false)
    })
})
