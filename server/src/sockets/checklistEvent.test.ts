import { beforeEach, describe, expect, it, vi } from "vitest"

const state = vi.hoisted(() => ({
    assignees: [] as { userId: string }[],
    emits: [] as { rooms: string[]; except: string[]; event: string; payload: unknown }[],
}))

vi.mock("../config/db.js", () => ({
    db: { select: () => ({ from: () => ({ where: async () => state.assignees }) }) },
}))

vi.mock("./socket.js", () => ({
    getIO: () => ({
        to: (rooms: string | string[]) => {
            const list = Array.isArray(rooms) ? rooms : [rooms]
            let except: string[] = []
            const chain = {
                except: (skip: string[]) => { except = skip; return chain },
                emit: (event: string, payload: unknown) => { state.emits.push({ rooms: list, except, event, payload }) },
            }
            return chain
        },
    }),
}))

const { emitChecklistEvent, notifyRunAssignees } = await import("./checklistEvent.js")

const flush = () => new Promise((resolve) => setTimeout(resolve, 0))

describe("checklist events reach the people on the run", () => {
    beforeEach(() => {
        state.assignees = []
        state.emits = []
    })

    it("tells each assignee directly, skipping the store and admin rooms already told", async () => {
        state.assignees = [{ userId: "u1" }, { userId: "u2" }, { userId: "u1" }]
        await notifyRunAssignees("checklist-instance:created", "s1", "run1", { instanceId: "run1" })
        expect(state.emits).toEqual([{
            rooms: ["user:u1", "user:u2"],
            except: ["role:ADMIN", "role:PC", "role:OWNER", "store:s1"],
            event: "checklist-instance:created",
            payload: { instanceId: "run1" },
        }])
    })

    it("sends nothing extra when the run has nobody assigned", async () => {
        await notifyRunAssignees("checklist-instance:updated", "s1", "run1", { instanceId: "run1" })
        expect(state.emits).toEqual([])
    })

    it("keeps the store fanout and adds the assignee fanout for a run event", async () => {
        state.assignees = [{ userId: "traveller" }]
        emitChecklistEvent("checklist-instance:updated", { storeId: "s1" }, { instanceId: "run1" })
        await flush()
        expect(state.emits.some((e) => e.rooms.includes("store:s1"))).toBe(true)
        expect(state.emits.some((e) => e.rooms.includes("user:traveller") && e.except.includes("store:s1"))).toBe(true)
    })

    it("skips the assignee lookup for events that are not about one run", async () => {
        state.assignees = [{ userId: "u1" }]
        emitChecklistEvent("checklist-instance:deleted", {}, { count: 3 })
        await flush()
        expect(state.emits.some((e) => e.rooms.includes("user:u1"))).toBe(false)
    })
})
