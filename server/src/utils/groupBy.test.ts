import { describe, expect, it } from "vitest"
import { groupBy, groupInto, groupValues } from "./groupBy.js"

const links = [
    { runId: "a", userId: "u1" },
    { runId: "b", userId: "u2" },
    { runId: "a", userId: "u3" },
]

describe("groupBy", () => {
    it("keeps rows in their original order inside each group", () => {
        expect(groupBy(links, (l) => l.runId)).toEqual(new Map([
            ["a", [links[0], links[2]]],
            ["b", [links[1]]],
        ]))
    })

    it("returns an empty map for no rows", () => {
        expect(groupBy([], (l: { id: string }) => l.id).size).toBe(0)
    })
})

describe("groupValues", () => {
    it("stores the picked value instead of the row", () => {
        expect(groupValues(links, (l) => l.runId, (l) => l.userId)).toEqual(new Map([
            ["a", ["u1", "u3"]],
            ["b", ["u2"]],
        ]))
    })
})

describe("groupInto", () => {
    it("adds to groups that already exist and keeps empty seeded groups", () => {
        const seeded = new Map([["a", ["owner"]], ["c", []]])
        expect(groupInto(seeded, links, (l) => l.runId, (l) => l.userId)).toEqual(new Map([
            ["a", ["owner", "u1", "u3"]],
            ["c", []],
            ["b", ["u2"]],
        ]))
    })
})
