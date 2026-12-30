import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { asc, eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, notifications, refreshTokens, stores, users } from "../../db/schema/core.js"
import { checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { checklistInstanceItems, checklistInstanceItemSubmissions, checklistInstances } from "../../db/schema/checklistInstance.js"
import { hashPassword } from "../../utils/password.js"
import { bootApp, PASSWORD } from "../../test/integrationHarness.js"
import { orgLocalDate } from "../checklistInstances/checklistReportRange.js"

const rohru = createId()
const solan = createId()
const teams = { [rohru]: createId(), [solan]: createId() }
const ids = {
    admin: createId(), rohruAuditor: createId(), solanAuditor: createId(),
    mohan: createId(), neha: createId(), amit: createId(), guest: createId(),
}
type Who = keyof typeof ids
const storeOf: Record<Who, string> = { admin: rohru, rohruAuditor: rohru, solanAuditor: solan, mohan: rohru, neha: rohru, amit: solan, guest: solan }
const nameOf = new Map(Object.entries(ids).map(([name, id]) => [id, name]))
const made: string[] = []
let app: Application
let token = ""

const call = (method: "get" | "post" | "patch" | "put" | "delete", path: string) => request(app)[method](path).set("Authorization", `Bearer ${token}`)
const check = (label: string, extra: Record<string, unknown> = {}) => ({ label, itemType: "AUDIT", accessories: ["Badge", "Belt"], ...extra })
const create = async (extra: Record<string, unknown>) => {
    const res = await call("post", "/checklist-definitions").send({
        name: `Uniform ${createId().slice(0, 6)}`, storeIds: [rohru, solan], recurrence: "DAILY", scoringMode: "POINTS",
        startDate: orgLocalDate(new Date()), activeWeekdays: [0, 1, 2, 3, 4, 5, 6], assigneeIds: [ids.rohruAuditor, ids.solanAuditor], ...extra,
    })
    if (res.status === 201) made.push(res.body.data.id as string)
    return res
}
/** Who each question of a store's open audit checks. */
const askedAt = async (definitionId: string, storeId: string) => {
    const rows = await db.select({ label: checklistInstanceItems.label, userId: checklistInstanceItemSubmissions.userId, storeId: checklistInstances.storeId })
        .from(checklistInstances)
        .innerJoin(checklistInstanceItems, eq(checklistInstanceItems.instanceId, checklistInstances.id))
        .leftJoin(checklistInstanceItemSubmissions, eq(checklistInstanceItemSubmissions.itemId, checklistInstanceItems.id))
        .where(eq(checklistInstances.definitionId, definitionId)).orderBy(asc(checklistInstanceItems.order))
    const asked: Record<string, string[]> = {}
    for (const row of rows) if (row.storeId === storeId) asked[row.label] = [...(asked[row.label] ?? []), nameOf.get(row.userId ?? "") ?? "nobody"].sort()
    return asked
}
const setOccupation = async (who: Who[], occupation: string | null) => {
    expect((await call("patch", "/users/bulk").send({ ids: who.map((w) => ids[w]), occupation })).status).toBe(200)
}

beforeAll(async () => {
    app = await bootApp()
    const tag = createId().slice(0, 8)
    await db.insert(stores).values([{ id: rohru, name: `Rohru ${tag}` }, { id: solan, name: `Solan ${tag}` }])
    await db.insert(departments).values([rohru, solan].map((storeId) => ({ id: teams[storeId]!, name: `Sales ${storeId.slice(0, 6)}`, shortName: `Sales ${storeId.slice(0, 6)}`, storeId })))
    const passwordHash = await hashPassword(PASSWORD)
    for (const who of Object.keys(ids) as Who[]) {
        await db.insert(users).values({
            id: ids[who], email: `${who.toLowerCase()}.${tag}@itest.local`, passwordHash, firstName: who, role: who === "admin" ? "ADMIN" : "USER",
            isActive: true, mustChangePassword: false, storeId: storeOf[who], departmentId: teams[storeOf[who]]!,
        })
    }
    token = (await request(app).post("/auth/login").send({ email: `admin.${tag}@itest.local`, password: PASSWORD })).body.accessToken as string
    await setOccupation(["mohan", "amit"], "Sadri Boys")
    await setOccupation(["neha"], "Saree Girls")
})

afterAll(async () => {
    const userIds = Object.values(ids)
    if (made.length) await db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, made))
    await db.delete(notifications).where(inArray(notifications.recipientId, userIds))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, userIds))
    await db.delete(users).where(inArray(users.id, userIds))
    await db.delete(departments).where(inArray(departments.id, Object.values(teams)))
    await db.delete(stores).where(inArray(stores.id, [rohru, solan]))
})

describe("audits by occupation", () => {
    it("gives each store its own people under their uniform, with anyone added by name", async () => {
        const res = await create({ items: [
            check("Sadri Boys", { auditOccupations: ["sadri boys", "Sadri Boys"] }),
            check("Saree Girls", { auditOccupations: ["Saree Girls"], auditUserIds: [ids.guest] }),
            check("Security", { auditOccupations: ["Security"] }),
        ] })
        expect(res.status).toBe(201)
        const id = res.body.data.id as string
        expect((res.body.data.items as { auditOccupations: string[] | null }[])[0]!.auditOccupations).toHaveLength(1)
        expect(await askedAt(id, rohru)).toEqual({ "Sadri Boys": ["mohan"], "Saree Girls": ["neha"] })
        expect(await askedAt(id, solan)).toEqual({ "Sadri Boys": ["amit"], "Saree Girls": ["guest"] })
    })

    it("moves people in today's open audit as soon as their occupation changes", async () => {
        const id = (await create({ items: [check("Sadri Boys", { auditOccupations: ["Sadri Boys"] }), check("Security", { auditOccupations: ["Security"] })] })).body.data.id as string
        await setOccupation(["neha"], "Security")
        await setOccupation(["guest"], "Sadri Boys")
        expect(await askedAt(id, rohru)).toEqual({ "Sadri Boys": ["mohan"], Security: ["neha"] })
        expect(await askedAt(id, solan)).toEqual({ "Sadri Boys": ["amit", "guest"] })

        expect((await call("patch", `/users/${ids.guest}`).send({ occupationId: null })).status).toBe(200)
        expect(await askedAt(id, solan)).toEqual({ "Sadri Boys": ["amit"] })
        await setOccupation(["neha"], "Saree Girls")
        expect(await askedAt(id, rohru)).toEqual({ "Sadri Boys": ["mohan"] })
    })

    it("keeps everyone with one auditor who covers both stores", async () => {
        const id = (await create({ assigneeIds: [ids.solanAuditor], items: [check("Sadri Boys", { auditOccupations: ["Sadri Boys"] })] })).body.data.id as string
        expect(await askedAt(id, solan)).toEqual({ "Sadri Boys": ["amit", "mohan"] })
        expect(await askedAt(id, rohru)).toEqual({})
    })

    it("waits for the first person before a store gets an audit with nobody to check", async () => {
        const id = (await create({ items: [check("Coat Suit Boys", { auditOccupations: ["Coat Suit Boys"] })] })).body.data.id as string
        expect(await db.select().from(checklistInstances).where(eq(checklistInstances.definitionId, id))).toEqual([])
        await setOccupation(["guest"], "Coat Suit Boys")
        expect(await askedAt(id, solan)).toEqual({ "Coat Suit Boys": ["guest"] })
        expect(await askedAt(id, rohru)).toEqual({})
    })

    it("follows an occupation to its new name", async () => {
        const id = (await create({ storeIds: [rohru], assigneeIds: [ids.rohruAuditor], items: [check("Saree Girls", { auditOccupations: ["Saree Girls"] })] })).body.data.id as string
        const list = (await call("get", "/departments")).body.data as { id: string; occupations: { id: string; name: string }[] }[]
        const own = list.find((d) => d.id === teams[rohru])!.occupations
        const renamed = own.map((o) => (o.name === "Saree Girls" ? { ...o, name: "Saree Team" } : o))
        expect((await call("patch", `/departments/${teams[rohru]}`).send({ occupations: renamed })).status).toBe(200)
        const [item] = (await call("get", `/checklist-definitions/${id}`)).body.data.items as { auditOccupations: string[] }[]
        expect(item!.auditOccupations).toContain("Saree Team")
        expect(await askedAt(id, rohru)).toEqual({ "Saree Girls": ["neha"] })
    })

    it("asks for an occupation or a person", async () => {
        expect((await create({ items: [check("Sadri Boys")] })).status).toBe(400)
        expect((await create({ items: [check("Sadri Boys", { auditOccupations: [] })] })).status).toBe(400)
    })

    it("shows each list on the Dress Types page with its items and people, until the audit is deleted", async () => {
        await setOccupation(["mohan", "amit"], "Sadri Boys")
        const label = `Sadri ${createId().slice(0, 6)}`
        const id = (await create({ items: [check(label, { auditOccupations: ["Sadri Boys"], auditUserIds: [ids.guest] })] })).body.data.id as string
        const shown = async () => {
            const res = await call("get", "/dress-types/overview")
            expect(res.status).toBe(200)
            return (res.body.data as { name: string }[]).find((row) => row.name === label)
        }
        const row = await shown()
        expect(row).toMatchObject({ source: "AUDIT", isActive: true, items: ["Badge", "Belt"], peopleCount: 3, audits: [{ id }] })
        expect((row as unknown as { people: { name: string }[] }).people.map((p) => p.name)).toEqual(["amit", "guest", "mohan"])
        await db.update(checklistDefinitions).set({ deletedAt: new Date() }).where(eq(checklistDefinitions.id, id))
        expect(await shown()).toBeUndefined()
    })

    it("changes a list's people from the Dress Types page, in today's audit too", async () => {
        await setOccupation(["mohan", "amit"], "Sadri Boys")
        await setOccupation(["neha", "guest"], null)
        const tag = createId().slice(0, 6)
        const [sadri, saree] = [`Sadri ${tag}`, `Saree ${tag}`]
        const id = (await create({ items: [check(sadri, { auditOccupations: ["Sadri Boys"] }), check(saree, { auditOccupations: ["Saree Girls"] })] })).body.data.id as string
        const change = (label: string, body: Record<string, unknown>) => call("patch", "/dress-types/people").send({ id: `audit:${label.toLowerCase()}`, ...body })

        expect((await change(saree, { join: [ids.neha, ids.mohan, ids.guest] })).body.data).toEqual({ audits: 1 })
        expect(await askedAt(id, rohru)).toEqual({ [saree]: ["mohan", "neha"] })
        expect(await askedAt(id, solan)).toEqual({ [sadri]: ["amit"], [saree]: ["guest"] })

        // Back on the list their occupation belongs to, and off the other one.
        expect((await change(sadri, { join: [ids.mohan], leave: [ids.amit] })).status).toBe(200)
        expect(await askedAt(id, rohru)).toEqual({ [sadri]: ["mohan"], [saree]: ["neha"] })
        expect(await askedAt(id, solan)).toEqual({ [saree]: ["guest"] })

        const stored = (await call("get", `/checklist-definitions/${id}`)).body.data
        expect(stored.items[0].auditLeftOut).toEqual([ids.amit])
        const [open] = await db.select({ version: checklistDefinitions.version }).from(checklistDefinitions).where(eq(checklistDefinitions.id, id))
        expect(open!.version).toBe(3)

        expect((await change(`gone ${tag}`, { join: [ids.neha] })).status).toBe(404)
        expect((await change(sadri, { join: [], leave: [] })).status).toBe(400)
    })

    it("sets the type on people when it was added by hand", async () => {
        const type = (await call("post", "/dress-types").send({ name: `Hand ${createId().slice(0, 6)}` })).body.data as { id: string }
        const holders = async () => ((await call("get", "/dress-types/overview")).body.data as { id: string; people: { name: string }[] }[]).find((t) => t.id === type.id)!.people.map((p) => p.name)
        expect((await call("patch", "/dress-types/people").send({ id: type.id, join: [ids.neha, ids.guest] })).status).toBe(200)
        expect(await holders()).toEqual(["guest", "neha"])
        expect((await call("patch", "/dress-types/people").send({ id: type.id, leave: [ids.neha, ids.guest] })).status).toBe(200)
        expect(await holders()).toEqual([])
        expect((await call("delete", `/dress-types/${type.id}`)).status).toBe(200)
    })
})
