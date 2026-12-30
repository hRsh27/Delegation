import { describe, expect, it } from "vitest"
import { diffRevision, revisionSteps, type RevisionLogRow, type RevisionSnapshot } from "./checklistRevisionDiff.js"

const nameOf = (id: string) => ({ u1: "Asha Verma", u2: "Dev Patel", s1: "Karol Bagh", s2: "Andheri" })[id] ?? id

const item = (id: string, order: number, extra: RevisionSnapshot = {}): RevisionSnapshot => ({
    id, order, label: `Question ${id}`, itemType: "YES_NO", section: "Opening", isCritical: false, requiredImageCount: 0, referenceImageUrl: null, ...extra,
})
const base: RevisionSnapshot = {
    version: 1, name: "Store opening", description: null, recurrence: "DAILY", activeWeekdays: null, startDate: "2026-12-01T00:00:00.000Z", endDate: null,
    exhibitionRanges: null, opensTime: "09:30", cutoffTime: "18:30", storeIds: ["s1"], assigneeIds: ["u1"], reviewerIds: [], items: [item("a", 0), item("b", 1)],
}
const diff = (after: RevisionSnapshot, before = base) => diffRevision(before, { ...base, ...after }, nameOf)

const row = (id: string, action: string, after: unknown, before: unknown = null): RevisionLogRow =>
    ({ id, action, actorId: "u1", actorName: "Asha Verma", before, after, createdAt: new Date(2026, 11, 1) })

describe("diffRevision", () => {
    it("reports nothing for a save that changed nothing", () => {
        expect(diff({ version: 2, activeWeekdays: [0, 1, 2, 3, 4, 5, 6], completionRate: 80 })).toEqual([])
    })

    it("words schedule changes", () => {
        expect(diff({ opensTime: "00:15", activeWeekdays: [0, 1], endDate: "2026-12-31T00:00:00.000Z" })).toEqual([
            { group: "setup", kind: "changed", label: "Working days", from: "Every day", to: "Mon, Sun" },
            { group: "setup", kind: "changed", label: "Ends", from: null, to: "31 Dec 2026" },
            { group: "setup", kind: "changed", label: "Opens", from: "9:30 AM", to: "12:15 AM" },
        ])
    })

    it("names the stores and people that were added or removed", () => {
        expect(diff({ storeIds: ["s1", "s2"], assigneeIds: ["u2"] })).toEqual([
            { group: "setup", kind: "added", label: "Stores", names: ["Andheri"] },
            { group: "people", kind: "added", label: "Fills it in", names: ["Dev Patel"] },
            { group: "people", kind: "removed", label: "Fills it in", names: ["Asha Verma"] },
        ])
    })

    it("lists added, removed and edited questions", () => {
        expect(diff({ items: [item("b", 0, { isCritical: true }), item("c", 1)] })).toEqual([
            { group: "questions", kind: "added", label: "Question c" },
            { group: "questions", kind: "removed", label: "Question a" },
            { group: "questions", kind: "changed", label: "Question b", parts: [{ label: "Critical", from: "Off", to: "On" }] },
        ])
    })

    it("reports a new order once", () => {
        expect(diff({ items: [item("b", 0), item("a", 1)] })).toEqual([{ group: "questions", kind: "changed", label: "Question order" }])
    })

    it("reports a renamed section once, but a question moved between sections on the question", () => {
        expect(diff({ items: [item("a", 0, { section: "Start" }), item("b", 1, { section: "Start" })] })).toEqual([
            { group: "questions", kind: "changed", label: "Section name", from: "Opening", to: "Start" },
        ])
        expect(diff({ items: [item("a", 0), item("b", 1, { section: "Cash" })] })).toEqual([
            { group: "questions", kind: "changed", label: "Question b", parts: [{ label: "Section", from: "Opening", to: "Cash" }] },
        ])
    })

    it("shows a replaced example photo without its address", () => {
        const before = { ...base, items: [item("a", 0, { referenceImageUrl: "/uploads/1.jpg" })] }
        expect(diff({ items: [item("a", 0, { referenceImageUrl: "/uploads/2.jpg" })] }, before)[0]?.parts).toEqual([{ label: "Example photo", from: "Old photo", to: "New photo" }])
    })

    it("skips fields an old row never recorded", () => {
        expect(diffRevision({ name: "Old" }, { ...base, name: "New" }, nameOf)).toEqual([{ group: "setup", kind: "changed", label: "Name", from: "Old", to: "New" }])
    })
})

describe("diffRevision for changes made outside the builder", () => {
    it("words settings copied from another checklist", () => {
        const before = { version: 2, isCritical: false, headGraceDays: 5, staysOpen: false }
        expect(diffRevision(before, { version: 3, isCritical: true, headGraceDays: 1, staysOpen: false, copiedFrom: "Store closing" }, nameOf)).toEqual([
            { group: "setup", kind: "changed", label: "Critical checklist", from: "Off", to: "On" },
            { group: "setup", kind: "changed", label: "Extra days for the head", from: "5 days", to: "1 day" },
        ])
    })

    it("names the people moved on the Dress Types page", () => {
        expect(diffRevision({ name: "Uniform" }, { name: "Uniform", version: 3, list: "Boys", peopleAdded: "Dev Patel, Asha Verma", peopleTakenOff: "" }, nameOf)).toEqual([
            { group: "people", kind: "added", label: "Boys", names: ["Dev Patel", "Asha Verma"] },
        ])
    })
})

describe("revisionSteps", () => {
    it("pairs older rows with the row ahead of them", () => {
        const steps = revisionSteps([row("1", "CREATE", base), row("2", "UPDATE", { ...base, version: 2, name: "B" }), row("3", "DEACTIVATE", { ...base, version: 2, name: "B" })])
        expect(steps.map((s) => [s.action, s.version, s.before?.name])).toEqual([["created", 1, undefined], ["revised", 2, "Store opening"], ["paused", 2, "B"]])
    })

    it("puts saves from the same second in version order", () => {
        const steps = revisionSteps([row("9", "UPDATE", { ...base, version: 3 }), row("5", "CREATE", base), row("7", "UPDATE", { ...base, version: 2 })])
        expect(steps.map((s) => s.version)).toEqual([1, 2, 3])
    })

    it("prefers the row's own before", () => {
        const [, step] = revisionSteps([row("1", "CREATE", base), row("2", "UPDATE", { ...base, version: 2 }, { ...base, name: "Changed elsewhere" })])
        expect(step?.before?.name).toBe("Changed elsewhere")
    })

    it("has no before when the earlier rows were cleared", () => {
        expect(revisionSteps([row("5", "UPDATE", { ...base, version: 5 })])[0]?.before).toBeNull()
    })

    it("keeps the full checklist after an older roster-only row", () => {
        const steps = revisionSteps([
            row("1", "CREATE", base),
            row("2", "UPDATE", { exhibitionRanges: [{ start: "2026-12-05", end: "2026-12-07" }] }),
            row("3", "UPDATE", { ...base, version: 3 }),
        ])
        expect(steps[1]?.version).toBe(2)
        expect(steps[2]?.before?.items).toEqual(base.items)
        expect(diffRevision(steps[1]!.before!, steps[1]!.after, nameOf)).toEqual([
            { group: "setup", kind: "changed", label: "Exhibitions", from: null, to: "5 Dec 2026 to 7 Dec 2026" },
        ])
    })
})
