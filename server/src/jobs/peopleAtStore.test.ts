import { describe, expect, it } from "vitest"
import { peopleAtStore } from "./checklistInstanceGenerator.job.js"

const people = [
    { id: "rohru", storeId: "R" },
    { id: "solan", storeId: "S" },
    { id: "floating", storeId: null },
    { id: "head-office", storeId: "HQ" },
]

describe("peopleAtStore", () => {
    it("keeps everyone when the checklist has one store", () => {
        expect(peopleAtStore(people, "R", ["R"]).map((p) => p.id)).toEqual(["rohru", "solan", "floating", "head-office"])
    })
    it("gives each store its own staff when the checklist covers several stores", () => {
        expect(peopleAtStore(people, "R", ["R", "S"]).map((p) => p.id)).toContain("rohru")
        expect(peopleAtStore(people, "S", ["R", "S"]).map((p) => p.id)).toEqual(["solan"])
    })
    it("puts people with no store, or another store, in one copy, the same one whatever the order", () => {
        for (const storeIds of [["R", "S"], ["S", "R"]]) {
            const copies = storeIds.map((id) => [id, peopleAtStore(people, id, storeIds).map((p) => p.id)])
            expect(Object.fromEntries(copies)).toEqual({ R: ["rohru", "floating", "head-office"], S: ["solan"] })
        }
    })
    it("puts them with a store's own staff, and in the first copy when no store has any", () => {
        const visitors = people.filter((p) => p.id !== "rohru" && p.id !== "solan")
        expect(peopleAtStore([...visitors, { id: "solan", storeId: "S" }], "R", ["R", "S"])).toEqual([])
        expect(peopleAtStore(visitors, "R", ["S", "R"]).map((p) => p.id)).toEqual(["floating", "head-office"])
        expect(peopleAtStore(visitors, "S", ["S", "R"])).toEqual([])
    })
})
