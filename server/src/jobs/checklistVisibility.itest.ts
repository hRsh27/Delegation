import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../config/db.js"
import { auditLogs, departments, extraWorkingDays, notifications, personLeaves, refreshTokens, stores, users, type Role } from "../db/schema/core.js"
import { checklistDefinitions } from "../db/schema/checklistDefinition.js"
import { checklistInstances } from "../db/schema/checklistInstance.js"
import { hashPassword } from "../utils/password.js"
import { orgLocalDate } from "../modules/checklistInstances/checklistReportRange.js"
import { bootApp, PASSWORD } from "../test/integrationHarness.js"
import { generateDueInstances } from "./checklistInstanceGenerator.job.js"

const today = orgLocalDate(new Date())
const weekday = new Date(`${today}T00:00:00Z`).getUTCDay()

type Who = "boss" | "admin" | "worker"

let app: Application
const shopId = createId()
const otherShopId = createId()
const departmentId = createId()
const people: Record<Who, { id: string; role: Role }> = {
    boss: { id: createId(), role: "ADMIN" },
    admin: { id: createId(), role: "ADMIN" },
    worker: { id: createId(), role: "USER" },
}
const tokens = {} as Record<Who, string>
const definitionIds: string[] = []

const call = (who: Who, method: "get" | "post" | "patch" | "put" | "delete", path: string) =>
    request(app)[method](path).set("Authorization", `Bearer ${tokens[who]}`)

const signIn = async (who: Who, email: string) => {
    tokens[who] = (await request(app).post("/auth/login").send({ email, password: PASSWORD })).body.accessToken as string
}

const create = async (extra: Record<string, unknown> = {}) => {
    const res = await call("boss", "post", "/checklist-definitions").send({
        name: `Opening round ${createId().slice(0, 6)}`,
        storeIds: [shopId],
        recurrence: "DAILY",
        startDate: today,
        activeWeekdays: null,
        assigneeIds: [people.admin.id, people.worker.id],
        items: [{ label: "Lights on?", itemType: "YES_NO" }],
        ...extra,
    })
    expect(res.status, JSON.stringify(res.body)).toBe(201)
    definitionIds.push(res.body.data.id as string)
    return res.body.data.id as string
}

/** Whether the checklist shows in a person's own list, as My checklists asks for it. */
const sees = async (who: Who, definitionId: string) => {
    const rows = (await call(who, "get", "/checklist-instances/mine?current=1&limit=100")).body.data as { definitionId: string }[]
    return rows.some((r) => r.definitionId === definitionId)
}
const quickPanelShows = async (who: Who, definitionId: string) => {
    const rows = (await call(who, "get", "/checklist-instances/mine/focus")).body.data as { definitionId: string }[]
    return rows.some((r) => r.definitionId === definitionId)
}
const setPerson = async (who: Who, body: Record<string, unknown>) => {
    const res = await call("boss", "patch", `/users/${people[who].id}`).send(body)
    expect(res.status, JSON.stringify(res.body)).toBe(200)
}

beforeAll(async () => {
    app = await bootApp()
    const tag = createId().slice(0, 8)
    await db.insert(stores).values([{ id: shopId, name: `Shop ${tag}` }, { id: otherShopId, name: `Other shop ${tag}` }])
    await db.insert(departments).values({ id: departmentId, name: `Floor ${tag}`, shortName: `Floor ${tag}`, storeId: shopId })
    const passwordHash = await hashPassword(PASSWORD)
    for (const [who, person] of Object.entries(people) as [Who, (typeof people)[Who]][]) {
        const email = `${who}.${tag}@itest.local`
        await db.insert(users).values({ ...person, email, passwordHash, firstName: who, isActive: true, mustChangePassword: false, storeId: shopId, departmentId })
        await signIn(who, email)
    }
})

afterEach(async () => {
    await db.delete(personLeaves).where(eq(personLeaves.userId, people.admin.id))
    await db.delete(extraWorkingDays).where(eq(extraWorkingDays.createdBy, people.boss.id))
    await db.update(users).set({ storeId: shopId, weekOffDays: null, isActive: true }).where(eq(users.id, people.admin.id))
    if (definitionIds.length) await db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, definitionIds.splice(0)))
})

afterAll(async () => {
    const ids = Object.values(people).map((p) => p.id)
    await db.delete(notifications).where(inArray(notifications.recipientId, ids))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, ids))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, ids))
    await db.delete(users).where(inArray(users.id, ids))
    await db.delete(departments).where(eq(departments.id, departmentId))
    await db.delete(stores).where(inArray(stores.id, [shopId, otherShopId]))
})

describe("an assigned checklist shows in its person's own list", () => {
    it("daily, for an admin like for anyone else", async () => {
        const id = await create()
        expect([await sees("admin", id), await sees("worker", id), await quickPanelShows("admin", id)]).toEqual([true, true, true])
    })

    it("one-time, whose checklist switches itself off once its run is made", async () => {
        const id = await create({ recurrence: "ONE_TIME" })
        expect([await sees("admin", id), await sees("worker", id), await quickPanelShows("admin", id)]).toEqual([true, true, true])
    })

    it("again after their leave is taken back", async () => {
        const leave = await call("boss", "post", "/leave").send({ userId: people.admin.id, startDate: today, endDate: today })
        expect(leave.status, JSON.stringify(leave.body)).toBe(201)
        const id = await create()
        expect([await sees("admin", id), await sees("worker", id)]).toEqual([false, true])
        const { id: leaveId } = (await db.select().from(personLeaves).where(eq(personLeaves.userId, people.admin.id)))[0]!
        expect((await call("boss", "delete", `/leave/${leaveId}`)).status).toBe(200)
        await vi.waitFor(async () => expect(await sees("admin", id)).toBe(true), { timeout: 5_000 })
    })

    it("on their day off once it becomes an extra working day", async () => {
        await setPerson("admin", { weekOffDays: [weekday] })
        const id = await create()
        expect([await sees("admin", id), await sees("worker", id)]).toEqual([false, true])
        const res = await call("boss", "post", "/extra-working-days").send({ dates: [today], reason: "Sale", scope: "PEOPLE", targetIds: [people.admin.id] })
        expect(res.status, JSON.stringify(res.body)).toBe(201)
        await vi.waitFor(async () => expect(await sees("admin", id)).toBe(true), { timeout: 5_000 })
    })

    it("again after their account is switched back on", async () => {
        await db.update(users).set({ isActive: false }).where(eq(users.id, people.admin.id))
        const id = await create({ assigneeIds: [people.worker.id, people.admin.id] })
        await setPerson("admin", { isActive: true })
        expect(await sees("admin", id)).toBe(true)
    })

    it("when a checklist on several stores has someone from none of them", async () => {
        const id = await create({ storeIds: [shopId, otherShopId] })
        await setPerson("admin", { storeId: null })
        await generateDueInstances()
        expect([await sees("admin", id), await sees("worker", id)]).toEqual([true, true])
        const runs = await db.select().from(checklistInstances).where(eq(checklistInstances.definitionId, id))
        expect(runs).toHaveLength(1)
    })
})

describe("a checklist never drops out of its people's lists by itself", () => {
    it("closing at midnight with no opening time stays open all day", async () => {
        const id = await create({ cutoffTime: "00:00" })
        expect(await sees("worker", id)).toBe(true)
    })

    it("a one-time checklist moved to a later day goes live again for that day", async () => {
        const id = await create({ recurrence: "ONE_TIME" })
        const { version, name } = (await call("boss", "get", `/checklist-definitions/${id}`)).body.data
        const later = new Date(Date.parse(`${today}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)
        const res = await call("boss", "put", `/checklist-definitions/${id}`).send({ name, version, storeIds: [shopId], recurrence: "ONE_TIME", startDate: later, assigneeIds: [people.worker.id], items: [{ label: "Lights on?", itemType: "YES_NO" }] })
        expect(res.status, JSON.stringify(res.body)).toBe(200)
        expect(await db.select().from(checklistInstances).where(eq(checklistInstances.definitionId, id))).toHaveLength(0)
        expect((await call("boss", "get", `/checklist-definitions/${id}`)).body.data.isActive).toBe(true)
    })

    it("a deleted sent-back run does not lock the person's other checklists", async () => {
        const [sentBack, other] = [await create(), await create()]
        const runOf = async (d: string) => (await db.select().from(checklistInstances).where(eq(checklistInstances.definitionId, d)))[0]!
        const bad = await runOf(sentBack)
        await db.update(checklistInstances).set({ verificationStatus: "REJECTED", rejectionCount: 1, sentBackAt: new Date(Date.now() - 3 * 3_600_000) }).where(eq(checklistInstances.id, bad.id))
        const open = await runOf(other)
        const item = (await call("worker", "get", `/checklist-instances/${open.id}`)).body.data.items[0]
        const answer = () => call("worker", "patch", `/checklist-instance-items/${item.id}`).send({ isDone: true, booleanAnswer: "YES" })
        expect((await answer()).status).toBe(400)
        expect((await call("boss", "delete", `/checklist-instances/${bad.id}`).send({ reason: "Wrong one" })).status).toBe(200)
        const res = await answer()
        expect(res.status, JSON.stringify(res.body)).toBe(200)
    })

    it("a restored checklist is back at once", async () => {
        const id = await create()
        expect((await call("boss", "delete", `/checklist-definitions/${id}`)).status).toBe(200)
        await db.delete(checklistInstances).where(eq(checklistInstances.definitionId, id))
        expect((await call("boss", "post", `/checklist-definitions/${id}/restore`)).status).toBe(200)
        expect(await sees("worker", id)).toBe(true)
    })
})
