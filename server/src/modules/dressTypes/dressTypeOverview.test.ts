import { describe, expect, it } from "vitest"
import { dressTypeOverview, type DressPerson, type DressTypeRow, type UniformQuestion } from "./dressTypeOverview.js"

const person = (id: string, gender: DressPerson["gender"] = "MALE"): DressPerson => ({ id, name: id, gender, occupation: null, store: null })
const question = (label: string, over: Partial<UniformQuestion> = {}): UniformQuestion => ({
    label, items: ["Badge"], itemsByType: {}, people: [], storeIds: ["rohru"], audit: { id: "a1", name: "Uniform Audit", isActive: true }, isUniformList: true, ...over,
})
const type = (id: string, name: string): DressTypeRow => ({ id, name, gender: null, isActive: true, peopleCount: 0, auditQuestionCount: 0 })

describe("dressTypeOverview", () => {
    it("joins the same list of two audits into one", () => {
        const [sadri, ...rest] = dressTypeOverview([], new Map(), [
            question("Sadri Boys", { items: ["Badge", "Belt"], people: [person("mohan")] }),
            question(" sadri  boys", { items: ["badge", "Hanky"], people: [person("amit"), person("mohan")], storeIds: ["solan"], audit: { id: "a2", name: "Uniform Solan", isActive: true } }),
        ])
        expect(rest).toEqual([])
        expect(sadri).toMatchObject({ name: "Sadri Boys", source: "AUDIT", gender: "MALE", isActive: true, items: ["Badge", "Belt", "Hanky"], peopleCount: 2 })
        expect(sadri!.people.map((p) => p.id)).toEqual(["amit", "mohan"])
        expect(sadri!.audits.map((a) => a.id)).toEqual(["a1", "a2"])
        expect(sadri!.storeIds).toEqual(["rohru", "solan"])
    })

    it("lets a paused audit speak only when no running one has the list", () => {
        const old = question("Sadri Boys", { items: ["Old cap"], people: [person("gone")], audit: { id: "a0", name: "Old audit", isActive: false } })
        const [sadri] = dressTypeOverview([], new Map(), [old, question("Sadri Boys", { people: [person("mohan")] })])
        expect(sadri).toMatchObject({ items: ["Badge"], peopleCount: 1, isActive: true })
        expect(sadri!.audits.map((a) => a.id)).toEqual(["a0", "a1"])
        expect(dressTypeOverview([], new Map(), [old])[0]).toMatchObject({ items: ["Old cap"], isActive: false })
    })

    it("adds an audit's list to the type of the same name", () => {
        const rows = dressTypeOverview([type("t1", "Saree Girls")], new Map([["t1", [person("neha", "FEMALE")]]]), [
            question("Saree girls", { people: [person("asha", "FEMALE")] }),
            question("Everyone", { isUniformList: false, itemsByType: { t1: ["Pearl mala"] } }),
        ])
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({ id: "t1", source: "TYPE", items: ["Pearl mala", "Badge"] })
        expect(rows[0]!.people.map((p) => p.id)).toEqual(["asha", "neha"])
    })

    it("leaves out plain checklists and empty lists, and names no gender for a mixed group", () => {
        const rows = dressTypeOverview([], new Map(), [
            question("ID cards", { isUniformList: false }),
            question("Empty", { items: [] }),
            question("Security", { people: [person("a"), person("b", "FEMALE")], audit: { id: "a1", name: "Uniform Audit", isActive: false } }),
        ])
        expect(rows.map((r) => [r.name, r.gender, r.isActive])).toEqual([["Security", null, false]])
    })
})
