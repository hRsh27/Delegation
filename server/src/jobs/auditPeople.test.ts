import { describe, expect, it } from "vitest"
import { checkedAtStore, peopleToCheck } from "./auditPeople.js"

const at = (id: string, storeId: string | null) => ({ id, storeId })
const ids = (people: { id: string }[]) => people.map((p) => p.id)

describe("peopleToCheck", () => {
    const byOccupation = new Map([
        ["sadri boys", [at("mohan", "R"), at("amit", "S"), at("far", "X")]],
        ["gre", [at("neha", "R")]],
    ])

    it("adds everyone with the occupation to the people picked by name, once each", () => {
        expect(ids(peopleToCheck([at("guest", "R"), at("mohan", "R")], [" Sadri Boys", "GRE"], byOccupation, ["R", "S"]))).toEqual(["guest", "mohan", "amit", "neha"])
    })

    it("leaves out other stores and names nobody has", () => {
        expect(ids(peopleToCheck([], ["sadri boys", "Security"], byOccupation, ["R"]))).toEqual(["mohan"])
        expect(peopleToCheck([], null, byOccupation, ["R"])).toEqual([])
    })
})

describe("checkedAtStore", () => {
    const people = [at("mohan", "R"), at("amit", "S"), at("floating", null)]

    it("gives each store its own people when each has an auditor", () => {
        expect(ids(checkedAtStore(people, "R", ["R", "S"]))).toEqual(["mohan", "floating"])
        expect(ids(checkedAtStore(people, "S", ["R", "S"]))).toEqual(["amit", "floating"])
    })

    it("keeps everyone with the one auditor who covers both stores", () => {
        expect(ids(checkedAtStore(people, "S", ["S"]))).toEqual(["mohan", "amit", "floating"])
    })
})
