import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, occupations, refreshTokens, users } from "../../db/schema/core.js"
import { checklistDefinitionAssignees, checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { hashPassword } from "../../utils/password.js"
import { bootApp, PASSWORD } from "../../test/integrationHarness.js"

const tag = createId().slice(0, 8)
const team = createId()
const ids = { admin: createId(), pc: createId(), cleaner: createId(), auditor: createId(), left: createId() }
type Who = keyof typeof ids
type Row = { userId: string; occupation: string | null; checklists: string[] }
const lists = { cleaning: createId(), paused: createId(), audit: createId() }
const tokens: Partial<Record<Who, string>> = {}
let app: Application

const suggestions = async (who: "admin" | "pc") => {
    const res = await request(app).get("/users/occupation-suggestions").set("Authorization", `Bearer ${tokens[who]}`)
    expect(res.status).toBe(200)
    return new Map((res.body.data as Row[]).map((row) => [row.userId, row]))
}

beforeAll(async () => {
    app = await bootApp()
    await db.insert(departments).values({ id: team, name: `Floor ${tag}`, shortName: `Floor ${tag}` })
    const passwordHash = await hashPassword(PASSWORD)
    const roles: Record<Who, "ADMIN" | "PC" | "USER"> = { admin: "ADMIN", pc: "PC", cleaner: "USER", auditor: "USER", left: "USER" }
    await db.insert(users).values((Object.keys(ids) as Who[]).map((who) => ({
        id: ids[who], email: `${who}.${tag}@itest.local`, passwordHash, firstName: who, role: roles[who],
        isActive: who !== "left", mustChangePassword: false, departmentId: team,
    })))
    const list = { recurrence: "DAILY" as const, startDate: new Date(), createdBy: ids.admin }
    await db.insert(checklistDefinitions).values([
        { ...list, id: lists.cleaning, name: "Housekeeping Checklist Morning" },
        { ...list, id: lists.paused, name: "Cashier Closing CL", isActive: false },
        { ...list, id: lists.audit, name: "Housekeeping Audit", scoringMode: "POINTS" },
    ])
    await db.insert(checklistDefinitionAssignees).values([
        { definitionId: lists.cleaning, userId: ids.cleaner },
        { definitionId: lists.paused, userId: ids.cleaner },
        { definitionId: lists.audit, userId: ids.auditor },
        { definitionId: lists.cleaning, userId: ids.left },
    ])
    for (const who of ["admin", "pc", "cleaner"] as const) {
        tokens[who] = (await request(app).post("/auth/login").send({ email: `${who}.${tag}@itest.local`, password: PASSWORD })).body.accessToken as string
    }
})

afterAll(async () => {
    const userIds = Object.values(ids)
    await db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, Object.values(lists)))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, userIds))
    await db.delete(users).where(inArray(users.id, userIds))
    await db.delete(departments).where(inArray(departments.id, [team]))
})

describe("occupation suggestions", () => {
    it("reads running checklists only, and never an audit", async () => {
        const rows = await suggestions("admin")
        expect(rows.get(ids.cleaner)).toEqual({ userId: ids.cleaner, occupation: "Housekeeping", checklists: ["Housekeeping Checklist Morning"] })
        expect(rows.get(ids.auditor)).toEqual({ userId: ids.auditor, occupation: null, checklists: [] })
        expect(rows.has(ids.left)).toBe(false)
    })

    it("is for admins and PCs, and a PC sees only people they can change", async () => {
        expect((await request(app).get("/users/occupation-suggestions").set("Authorization", `Bearer ${tokens.cleaner}`)).status).toBe(403)
        const rows = await suggestions("pc")
        expect(rows.has(ids.cleaner)).toBe(true)
        expect(rows.has(ids.admin)).toBe(false)
    })

    it("leaves people out once they have an occupation", async () => {
        const res = await request(app).patch("/users/bulk").set("Authorization", `Bearer ${tokens.pc}`).send({ ids: [ids.cleaner], occupation: "Housekeeping" })
        expect(res.status).toBe(200)
        expect((await suggestions("admin")).has(ids.cleaner)).toBe(false)
    })

    it("reads a staff list for a PC, and for nobody else", async () => {
        const send = (who: Who) => request(app).post("/users/occupation-file").set("Authorization", `Bearer ${tokens[who]}`)
            .attach("file", Buffer.from("Name,Designation\nAsha,Driver\n"), { filename: "staff.csv", contentType: "text/csv" })
        const res = await send("pc")
        expect(res.status).toBe(200)
        expect(res.body.data).toEqual([{ name: "Asha", email: "", occupation: "Driver", active: true }])
        expect((await send("cleaner")).status).toBe(403)
    })

    it("saves everyone's occupation together, or nobody's", async () => {
        const save = (who: Who, people: { id: string; occupation: string }[]) =>
            request(app).patch("/users/occupations").set("Authorization", `Bearer ${tokens[who]}`).send({ people })
        const occupationOf = async (id: string) => (await db.select({ id: users.occupationId }).from(users).where(eq(users.id, id)))[0]!.id
        const before = await occupationOf(ids.cleaner)

        expect((await save("pc", [{ id: ids.cleaner, occupation: "Driver" }, { id: ids.admin, occupation: "Driver" }])).status).toBe(403)
        expect((await save("cleaner", [{ id: ids.cleaner, occupation: "Driver" }])).status).toBe(403)
        expect(await occupationOf(ids.cleaner)).toBe(before)

        const res = await save("pc", [{ id: ids.cleaner, occupation: "Driver" }, { id: ids.auditor, occupation: "driver" }, { id: ids.pc, occupation: "MIS Executive" }])
        expect(res.body.data).toEqual({ updated: 3 })
        expect(await occupationOf(ids.auditor)).toBe(await occupationOf(ids.cleaner))
        const names = await db.select({ name: occupations.name }).from(occupations).where(eq(occupations.departmentId, team))
        expect(names.map((o) => o.name).sort()).toEqual(["Driver", "Housekeeping", "MIS Executive"])
    })

    it("still keeps a PC from changing an admin in a bulk change", async () => {
        const res = await request(app).patch("/users/bulk").set("Authorization", `Bearer ${tokens.pc}`).send({ ids: [ids.admin], occupation: "Housekeeping" })
        expect(res.status).toBe(403)
    })

    it("names what each person does wherever people are listed to pick from", async () => {
        await request(app).patch("/users/occupations").set("Authorization", `Bearer ${tokens.admin}`).send({ people: [{ id: ids.pc, occupation: "MIS Executive" }] })
        const occupationIn = async (path: string) => {
            const res = await request(app).get(path).set("Authorization", `Bearer ${tokens.admin}`)
            expect(res.status).toBe(200)
            const people = (Array.isArray(res.body.data) ? res.body.data : res.body.data.people) as { id: string; occupation: string | null }[]
            return people.find((p) => p.id === ids.pc)?.occupation
        }
        for (const path of ["/users/assignable", "/approval-cover/people", "/scores/email/recipients"]) expect(await occupationIn(path), path).toBe("MIS Executive")
    })
})
