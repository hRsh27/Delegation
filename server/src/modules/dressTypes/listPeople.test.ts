import { describe, expect, it } from "vitest"
import { planListChange } from "./listPeople.js"
import type { TeamCheck } from "./teamChecks.js"

const check = (id: string, label: string, over: Partial<TeamCheck> = {}): TeamCheck => ({
    id, label, items: ["Badge"], itemsByType: {}, storeIds: ["rohru"], audit: { id: "a1", name: "Uniform", isActive: true }, isUniformList: true,
    pickedIds: [], followedIds: [], leftOut: [], personIds: [], ...over,
})
const at = (id: string, storeId: string | null = "rohru") => ({ id, storeId })
const plan = (checks: TeamCheck[], change: Partial<Parameters<typeof planListChange>[2]>, key = "saree girls") =>
    planListChange(checks, key, { join: [], leave: [], onlyHere: false, ...change })
        .map(({ check: { id }, pick, unpick, leftOut }) => ({ id, pick, unpick, leftOut }))

describe("planListChange", () => {
    it("adds people by name and takes off the ones added by name", () => {
        expect(plan([check("q1", "Saree Girls", { pickedIds: ["neha"] })], { join: [at("asha")], leave: ["neha"] }))
            .toEqual([{ id: "q1", pick: ["asha"], unpick: ["neha"], leftOut: [] }])
    })

    it("leaves out someone who is there through an occupation, and takes them back without a name", () => {
        const following = check("q1", "Saree Girls", { followedIds: ["neha", "asha"] })
        expect(plan([following], { leave: ["neha"] })).toEqual([{ id: "q1", pick: [], unpick: [], leftOut: ["neha"] }])
        expect(plan([{ ...following, leftOut: ["neha"] }], { join: [at("neha")] })).toEqual([{ id: "q1", pick: [], unpick: [], leftOut: [] }])
    })

    it("adds a person only on the audits of their own store", () => {
        const solan = check("q2", "saree  girls", { storeIds: ["solan"], audit: { id: "a2", name: "Uniform Solan", isActive: true } })
        expect(plan([check("q1", "Saree Girls"), solan], { join: [at("mina", "solan"), at("nowhere", null)] })).toEqual([{ id: "q2", pick: ["mina"], unpick: [], leftOut: [] }])
    })

    it("takes whoever joins off the other lists of that audit only when asked", () => {
        const lists = [
            check("q1", "Saree Girls"), check("q2", "Coat Suit Girls", { pickedIds: ["asha"] }), check("q3", "GRE", { followedIds: ["asha"] }),
            check("q4", "Coat Suit Girls", { pickedIds: ["asha"], audit: { id: "a2", name: "Grooming", isActive: true } }),
        ]
        const join = [at("asha")]
        expect(plan(lists, { join })).toEqual([{ id: "q1", pick: ["asha"], unpick: [], leftOut: [] }])
        expect(plan(lists, { join, onlyHere: true })).toEqual([
            { id: "q1", pick: ["asha"], unpick: [], leftOut: [] }, { id: "q2", pick: [], unpick: ["asha"], leftOut: [] }, { id: "q3", pick: [], unpick: [], leftOut: ["asha"] },
        ])
    })

    it("changes nothing for people already where they should be", () => {
        expect(plan([check("q1", "Saree Girls", { pickedIds: ["asha"] })], { join: [at("asha")], leave: ["mohan"], onlyHere: true })).toEqual([])
    })
})
