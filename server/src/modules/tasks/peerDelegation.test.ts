import { describe, expect, it } from "vitest"
import { isInsideTeam, peerReviewersFor } from "./peerDelegation.js"

const giver = { sub: "u1", role: "USER" as const, departmentId: "d1" }

describe("isInsideTeam", () => {
    it("allows people from the giver's own department", () => {
        expect(isInsideTeam(giver, ["d1", "d1"])).toBe(true)
    })

    it("refuses anyone from another department", () => {
        expect(isInsideTeam(giver, ["d1", "d2"])).toBe(false)
        expect(isInsideTeam(giver, [null])).toBe(false)
    })

    it("refuses a giver with no department", () => {
        expect(isInsideTeam({ ...giver, departmentId: undefined }, ["d1"])).toBe(false)
    })
})

describe("peerReviewersFor", () => {
    it("makes the giver the reviewer of a colleague's work", () => {
        expect(peerReviewersFor(giver, ["u2"])).toEqual(["u1"])
        expect(peerReviewersFor(giver, ["u1", "u2"])).toEqual(["u1"])
    })

    it("names no reviewer when the giver only assigns themselves", () => {
        expect(peerReviewersFor(giver, ["u1"])).toEqual([])
    })
})
