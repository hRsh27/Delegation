import { beforeEach, describe, expect, it, vi } from "vitest"

const notifyMany = vi.fn(async () => [])
vi.mock("../../config/env.js", () => ({ env: { CHECKLIST_TIMEZONE_OFFSET_MINUTES: 330 } }))
vi.mock("../notifications/notificationCore.js", () => ({ notifyMany }))

const { notifyCoverRestored, notifyCoverStarted, notifyCoverStopped } = await import("./approvalCoverNotifications.js")

const cover = { fromUserId: "head", toUserId: "deputy", fromName: "Shiv Chauhan", toName: "Ravi Kumar" }
const sentTo = () => notifyMany.mock.calls.map((call) => (call as unknown as [string[]])[0][0])

describe("approval cover notifications", () => {
    beforeEach(() => notifyMany.mockClear())

    it("tells the person covering, with the org-local end day", async () => {
        const now = new Date("2026-12-21T05:00:00Z")
        await notifyCoverStarted({ ...cover, startsAt: now, endsAt: new Date("2027-01-04T18:29:59Z"), note: "Back on the 5th" }, now)
        expect(notifyMany).toHaveBeenCalledWith(["deputy"], expect.objectContaining({
            type: "APPROVAL_COVER_STARTED",
            message: expect.stringMatching(/^Until 4 Jan .*Back on the 5th/),
        }))
    })

    it("says when a scheduled cover starts", async () => {
        const now = new Date("2026-12-21T05:00:00Z")
        await notifyCoverStarted({ ...cover, startsAt: new Date("2026-12-24T18:30:00Z"), endsAt: new Date("2026-12-31T18:29:59Z"), note: null }, now)
        expect(notifyMany).toHaveBeenCalledWith(["deputy"], expect.objectContaining({ message: expect.stringMatching(/^From 25 Dec to 31 Dec/) }))
    })

    it("tells the head when the deputy stops it, and not the deputy", async () => {
        await notifyCoverStopped(cover, { id: "deputy", name: "Ravi Kumar" })
        expect(sentTo()).toEqual(["head"])
    })

    it("tells the deputy when the head stops it, and not the head", async () => {
        await notifyCoverStopped(cover, { id: "head", name: "Shiv Chauhan" })
        expect(sentTo()).toEqual(["deputy"])
    })

    it("tells both, naming the admin, when an admin stops it", async () => {
        await notifyCoverStopped(cover, { id: "admin", name: "Asha Admin" })
        expect(sentTo().sort()).toEqual(["deputy", "head"])
        expect(notifyMany.mock.calls.every((call) => JSON.stringify(call).includes("Asha Admin stopped it."))).toBe(true)
    })

    it("tells only the other side when a stop is undone", async () => {
        await notifyCoverRestored({ ...cover, endsAt: new Date("2027-01-04T18:29:59Z") }, "deputy")
        expect(notifyMany).toHaveBeenCalledTimes(1)
        expect(notifyMany).toHaveBeenCalledWith(["head"], expect.objectContaining({
            type: "APPROVAL_COVER_RESTORED",
            message: "The stop was undone. Ravi Kumar approves for you again until 4 Jan.",
        }))
    })
})
