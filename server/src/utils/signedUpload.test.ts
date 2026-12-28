import { afterEach, describe, expect, it, vi } from "vitest"
import { signUploadPath, verifyUploadSignature } from "./signedUpload.js"

const FILE = "/uploads/checklist-instances/a.jpg"
const HOUR = 60 * 60_000
const check = (link: string) => {
    const query = new URLSearchParams(link.split("?")[1])
    return verifyUploadSignature(FILE, query.get("exp"), query.get("sig"))
}

describe("signUploadPath", () => {
    afterEach(() => { vi.useRealTimers() })

    it("gives the same link through the day, so the browser keeps its copy", () => {
        vi.useFakeTimers({ now: new Date("2026-12-28T01:00:00Z") })
        const first = signUploadPath(FILE)
        vi.setSystemTime(new Date("2026-12-28T11:59:00Z"))
        expect(signUploadPath(FILE)).toBe(first)
        vi.setSystemTime(new Date("2026-12-28T12:00:00Z"))
        expect(signUploadPath(FILE)).not.toBe(first)
    })

    it("works for at least 12 hours and never past 24", () => {
        vi.useFakeTimers({ now: new Date("2026-12-28T11:59:00Z") })
        const late = signUploadPath(FILE)
        vi.setSystemTime(Date.now() + 12 * HOUR)
        expect(check(late)).toBe(true)
        vi.setSystemTime(new Date("2026-12-28T00:00:00Z"))
        const early = signUploadPath(FILE)
        vi.setSystemTime(Date.now() + 24 * HOUR + 1000)
        expect(check(early)).toBe(false)
    })
})
