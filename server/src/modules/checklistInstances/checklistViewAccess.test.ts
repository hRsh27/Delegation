import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({ departmentOf: {} as Record<string, string> }))

vi.mock("../../config/db.js", () => ({
    db: {
        select: () => ({
            from: () => ({
                where: async () => Object.values(state.departmentOf).map((departmentId) => ({ departmentId })),
            }),
        }),
    },
}))
vi.mock("../approvalCover/approvalCover.service.js", () => ({ approvalCoverService: { activeCoversFor: async () => [] } }))

const { assertCanView, headTeamOf } = await import("./checklistInstanceShared.js")

const run = { assigneeIds: ["filler"], reviewerIds: ["reviewer"] }
const head = (departmentId?: string) => ({ sub: "head", role: "MANAGER" as const, departmentId })

describe("who can open a checklist run", () => {
    beforeEach(() => {
        state.departmentOf = { filler: "sales" }
    })

    it("lets a department head open a run filled by their team", async () => {
        await expect(assertCanView(run, head("sales"))).resolves.toBeUndefined()
        await expect(assertCanView(run, { ...head("sales"), role: "SENIOR" })).resolves.toBeUndefined()
    })

    it("keeps a department head out of another team's run", async () => {
        await expect(assertCanView(run, head("stores"))).rejects.toThrow()
    })

    it("keeps a head without a department out", async () => {
        await expect(assertCanView(run, head())).rejects.toThrow()
    })

    it("still lets the picked reviewer in from any team", async () => {
        await expect(assertCanView(run, { sub: "reviewer", role: "MANAGER", departmentId: "stores" })).resolves.toBeUndefined()
    })

    it("does not widen anything for ordinary staff", async () => {
        await expect(assertCanView(run, { sub: "someone", role: "USER", departmentId: "sales" })).rejects.toThrow()
    })
})

describe("headTeamOf", () => {
    it("gives a head their department plus the runs they review", () => {
        expect(headTeamOf(head("sales"))).toEqual({ departmentId: "sales", reviewerId: "head" })
    })

    it("gives no team scope to other roles", () => {
        expect(headTeamOf({ sub: "x", role: "APPROVAL_MANAGER" })).toBeUndefined()
        expect(headTeamOf({ sub: "x", role: "USER" })).toBeUndefined()
    })
})
