import { describe, expect, it } from "vitest"
import { isBetweenTeammates, isInsideTeam } from "./peerDelegation.js"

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

describe("isBetweenTeammates", () => {
    it("is work given to someone else in the same department", () => {
        expect(isBetweenTeammates(giver, ["u2"], ["d1"])).toBe(true)
        expect(isBetweenTeammates(giver, ["u1", "u2"], ["d1", "d1"])).toBe(true)
    })

    it("is not work someone gave only themselves, or nobody yet", () => {
        expect(isBetweenTeammates(giver, ["u1"], ["d1"])).toBe(false)
        expect(isBetweenTeammates(giver, [], ["d1"])).toBe(false)
    })

    it("is not work that touches another department", () => {
        expect(isBetweenTeammates(giver, ["u2"], ["d1", "d2"])).toBe(false)
    })

    it("is not work from a head, PC or admin, which keeps its approval", () => {
        for (const role of ["MANAGER", "SENIOR", "PC", "ADMIN"] as const) expect(isBetweenTeammates({ ...giver, role }, ["u2"], ["d1"])).toBe(false)
    })
})
