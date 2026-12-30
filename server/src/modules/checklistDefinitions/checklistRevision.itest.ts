import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, checklistDefinitions, stores, users } from "../../db/schema/index.js"
import { bootApp, createTestUsers, PASSWORD, removeTestUsers } from "../../test/integrationHarness.js"

let app: Application
let definitionId = ""
const storeId = createId()
const userIds: string[] = []
const tokens: Record<string, string> = {}

const call = (method: "get" | "post" | "put" | "patch", path: string, role = "ADMIN") =>
    request(app)[method](`/checklist-definitions${path}`).set("Authorization", `Bearer ${tokens[role]}`)
const revisions = async (query = "") => (await call("get", `/${definitionId}/revisions${query}`).expect(200)).body.data

beforeAll(async () => {
    app = await bootApp()
    await db.insert(stores).values({ id: storeId, name: "Revision store" })
    const created = await createTestUsers(["ADMIN", "PC", "USER"])
    userIds.push(...created.map((u) => u.id))
    await db.update(users).set({ storeId }).where(inArray(users.id, userIds))
    for (const user of created) {
        const login = await request(app).post("/auth/login").send({ email: user.email, password: PASSWORD })
        tokens[user.role] = login.body.accessToken as string
    }
})

afterAll(async () => {
    if (definitionId) {
        await db.delete(auditLogs).where(eq(auditLogs.entityId, definitionId))
        await db.delete(checklistDefinitions).where(eq(checklistDefinitions.id, definitionId))
    }
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds))
    await removeTestUsers(userIds)
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("checklist revisions", () => {
    const body = { name: "Opening", storeIds: [storeId], recurrence: "DAILY", startDate: "2099-01-01T00:00:00.000Z", assigneeIds: [] as string[], items: [{ label: "Lights on?", itemType: "YES_NO" }] }

    it("counts each save and says what it changed", async () => {
        const created = await call("post", "").send(body).expect(201)
        definitionId = created.body.data.id
        expect(await revisions()).toMatchObject({ revisionCount: 0, nextPage: null, entries: [{ action: "created", version: 1 }] })

        const items = [{ ...body.items[0], id: created.body.data.items[0].id, isCritical: true }, { label: "Shutter open?", itemType: "YES_NO" }]
        await call("put", `/${definitionId}`).send({ ...body, name: "Store opening", assigneeIds: [userIds[2]], items, version: 1 }).expect(200)
        const page = await revisions()
        expect(page.revisionCount).toBe(1)
        expect(page.entries.find((e: { action: string }) => e.action === "revised")).toMatchObject({
            version: 2,
            actor: { name: "ADMIN" },
            changes: [
                { label: "Name", from: "Opening", to: "Store opening" },
                { label: "Status", from: "Off", to: "Live" },
                { kind: "added", label: "Shutter open?" },
                { kind: "changed", label: "Lights on?", parts: [{ label: "Critical", from: "Off", to: "On" }] },
                { kind: "added", label: "Fills it in", names: ["USER"] },
            ],
        })
    })

    it("counts a roster change, and shows a pause without counting it", async () => {
        await call("post", "/exhibition-roster").send({ storeIds: [storeId], exhibitionRanges: [{ start: "2099-02-01", end: "2099-02-05" }] }).expect(200)
        await call("patch", `/${definitionId}/active`).send({ isActive: false }).expect(200)
        const page = await revisions()
        expect(page.revisionCount).toBe(2)
        expect(page.entries.map((e: { action: string }) => e.action).sort()).toEqual(["created", "paused", "revised", "revised"])
        expect(page.entries.find((e: { version: number; action: string }) => e.action === "revised" && e.version === 3).changes).toEqual([
            { group: "setup", kind: "changed", label: "Exhibitions", from: null, to: "1 Feb 2099 to 5 Feb 2099" },
        ])
    })

    it("says what settings copied from another checklist changed", async () => {
        const source = await call("post", "").send({ ...body, name: "Closing", opensTime: "10:00", cutoffTime: "19:00" }).expect(201)
        const sourceId = source.body.data.id as string
        try {
            await call("post", `/${sourceId}/share-settings`).send({ settings: ["times"], definitionIds: [definitionId] }).expect(200)
            const page = await revisions()
            expect(page.revisionCount).toBe(3)
            const copied = page.entries.find((e: { version: number; action: string }) => e.action === "revised" && e.version === 4)
            expect(copied.changes).toContainEqual({ group: "setup", kind: "changed", label: "Opens", from: null, to: "10:00 AM" })
        } finally {
            await db.delete(auditLogs).where(eq(auditLogs.entityId, sourceId))
            await db.delete(checklistDefinitions).where(eq(checklistDefinitions.id, sourceId))
        }
    })

    it("pages through a long history", async () => {
        await db.insert(auditLogs).values(Array.from({ length: 20 }, (_, i) => ({
            entityType: "ChecklistDefinition", entityId: definitionId, action: "UPDATE", actorId: userIds[0]!, createdAt: new Date(2020, 0, i + 1), after: { name: `Name ${i}`, version: i + 1 },
        })))
        const first = await revisions()
        const second = await revisions("?page=2")
        expect([first.entries.length, first.nextPage, second.entries.length, second.nextPage]).toEqual([15, 2, 10, null])
        expect(first.entries.at(-1).changes).toEqual([{ group: "setup", kind: "changed", label: "Name", from: "Name 9", to: "Name 10" }])
        expect(second.entries.at(-1).changes).toBeNull()
    })

    it("lets a PC read it, but not staff", async () => {
        await call("get", `/${definitionId}/revisions`, "PC").expect(200)
        await call("get", `/${definitionId}/revisions`, "USER").expect(403)
        await call("get", `/${createId()}/revisions`).expect(404)
    })
})
