import { describe, expect, it } from "vitest"
import { nextStepLine, unclaimedHeadNotice } from "./claimMessages.js"

describe("claim messages", () => {
    it("tells the raiser the team can claim it when nobody was picked", () => {
        expect(nextStepLine(null, false)).toBe("Anyone in the team can claim it now.")
    })

    it("names the person, and says the clock waits for their claim", () => {
        expect(nextStepLine("Karan", true)).toBe("It is given to Karan. The clock starts when they claim it.")
    })

    it("says the person is working when no claim is needed", () => {
        expect(nextStepLine("Karan", false)).toBe("Karan is working on it.")
    })

    it("names who is holding up a ticket given to them", () => {
        const notice = unclaimedHeadNotice("Fix the light", "5 hours", true, "Karan")
        expect(notice.title).toBe("Karan has not claimed it yet")
        expect(notice.message).toContain("given to Karan 5 hours ago")
    })

    it("asks the head to pick someone when the team left it", () => {
        const notice = unclaimedHeadNotice("Fix the light", "1 day", false, null)
        expect(notice.title).toBe("Nobody has claimed this ticket")
        expect(notice.message).toContain("open to your team for 1 day")
    })
})
