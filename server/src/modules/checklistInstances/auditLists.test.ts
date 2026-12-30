import { describe, expect, it } from "vitest"
import { accessoriesForPerson, inListOrder } from "./auditLists.js"

const names = (rows: { name: string }[]) => rows.map((r) => r.name)
const row = (name: string) => ({ name })

describe("inListOrder", () => {
    it("follows the builder's list, with items it no longer has last", () => {
        expect(names(inListOrder(["Shoes", "Old scarf", "Badge", "Apron", "Shirt"].map(row), ["Shirt", "Badge", "Shoes"])))
            .toEqual(["Shirt", "Badge", "Shoes", "Apron", "Old scarf"])
    })

    it("gives two people the same order whatever order their rows came in", () => {
        const list = ["Shirt", "Badge", "Shoes"]
        expect(names(inListOrder(["Badge", "Shoes", "Shirt"].map(row), list))).toEqual(names(inListOrder(["Shoes", "Shirt", "Badge"].map(row), list)))
    })
})

describe("accessoriesForPerson", () => {
    const lists = { accessories: ["ID card"], accessoriesFemale: ["Saree"], accessoriesMale: [], accessoriesByType: { guard: ["Cap"] } }

    it("takes the dress type's list, then women's or men's, then everyone's", () => {
        expect(accessoriesForPerson(lists, { gender: "FEMALE", dressTypeId: "guard" })).toEqual(["Cap"])
        expect(accessoriesForPerson(lists, { gender: "FEMALE", dressTypeId: null })).toEqual(["Saree"])
        expect(accessoriesForPerson(lists, { gender: "MALE", dressTypeId: null })).toEqual(["ID card"])
    })
})
