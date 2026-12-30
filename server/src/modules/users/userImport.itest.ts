import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray, like } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, occupations, refreshTokens, stores, users } from "../../db/schema/core.js"
import { hashPassword } from "../../utils/password.js"
import { bootApp, PASSWORD } from "../../test/integrationHarness.js"

const tag = createId().slice(0, 8)
const [store, sales, admin] = [createId(), createId(), createId()]
const TEMPORARY = "Welcome2026"
const at = (name: string) => `${name}.${tag}@itest.local`
let app: Application
let token: string

const login = (email: string, password: string) => request(app).post("/auth/login").send({ email, password })
const importPeople = (body: object) => request(app).post("/users/import").set("Authorization", `Bearer ${token}`).send(body)

beforeAll(async () => {
    app = await bootApp()
    await db.insert(stores).values({ id: store, name: `Rohru ${tag}` })
    await db.insert(departments).values({ id: sales, name: `Sales ${tag}`, shortName: `Sales ${tag}`, storeId: store })
    await db.insert(users).values({ id: admin, email: at("admin"), passwordHash: await hashPassword(PASSWORD), firstName: "Admin", role: "ADMIN", mustChangePassword: false })
    token = (await login(at("admin"), PASSWORD)).body.accessToken as string
})

afterAll(async () => {
    const ids = (await db.select({ id: users.id }).from(users).where(like(users.email, `%.${tag}@itest.local`))).map((u) => u.id)
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, ids))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, ids))
    await db.delete(users).where(inArray(users.id, ids))
    await db.delete(departments).where(eq(departments.storeId, store))
    await db.delete(stores).where(eq(stores.id, store))
})

describe("adding people from a file", () => {
    it("gives everyone the same temporary password, their designation, department and store", async () => {
        const place = { role: "USER", departmentId: sales, storeId: store }
        const res = await importPeople({
            password: TEMPORARY,
            users: [
                { rowIndex: 2, email: at("asha"), firstName: "Asha", occupation: "Sales Assistant", ...place },
                { rowIndex: 3, email: at("ravi"), firstName: "Ravi", occupation: "sales assistant", ...place },
                { rowIndex: 4, email: at("admin"), firstName: "Taken", occupation: "Cashier", ...place },
            ],
        })
        expect(res.status).toBe(201)
        expect(res.body.data).toMatchObject({ created: 2, setupCodesSent: 0, withoutOccupation: 0, failed: [{ rowIndex: 4 }] })

        const added = await db.select({ email: users.email, storeId: users.storeId, occupation: occupations.name, mustChange: users.mustChangePassword }).from(users)
            .leftJoin(occupations, eq(occupations.id, users.occupationId)).where(inArray(users.email, [at("asha"), at("ravi")]))
        expect(added).toHaveLength(2)
        for (const person of added) expect(person).toMatchObject({ storeId: store, occupation: "Sales Assistant", mustChange: true })
        // One spelling is one occupation, and the row that failed left none behind.
        expect(await db.select({ name: occupations.name }).from(occupations).where(eq(occupations.departmentId, sales))).toEqual([{ name: "Sales Assistant" }])
    })

    it("gives people already in the app their designation and employee ID, and a department only when they have none", async () => {
        const [placed, unplaced] = [createId(), createId()]
        const other = createId()
        await db.insert(departments).values({ id: other, name: `Accounts ${tag}`, shortName: `Accounts ${tag}`, storeId: store })
        const base = { passwordHash: "x", role: "USER" as const, storeId: store }
        await db.insert(users).values([
            { ...base, id: placed, email: at("placed"), firstName: "Placed", departmentId: sales },
            { ...base, id: unplaced, email: at("unplaced"), firstName: "Unplaced" },
        ])
        const [idA, idB] = [`A${tag}`.toUpperCase(), `B${tag}`.toUpperCase()]
        const res = await importPeople({
            password: TEMPORARY,
            users: [{ rowIndex: 2, email: at("numbered"), firstName: "Numbered", role: "USER", employeeId: idB.toLowerCase() }],
            updates: [
                { rowIndex: 3, id: placed, occupation: "Cashier", departmentId: other, employeeId: idA },
                { rowIndex: 4, id: unplaced, occupation: "Accountant", departmentId: other },
                { rowIndex: 5, id: admin, employeeId: idB },
                { rowIndex: 6, id: createId(), occupation: "Driver" },
            ],
        })
        expect(res.status).toBe(201)
        expect(res.body.data).toMatchObject({ created: 1, updated: 2, failed: [{ rowIndex: 5, email: at("admin") }, { rowIndex: 6 }] })
        expect(res.body.data.failed[0].reason).toContain("already belongs to Numbered")
        const after = await db.select({ id: users.id, departmentId: users.departmentId, role: users.role, occupation: occupations.name, employeeId: users.employeeId }).from(users)
            .leftJoin(occupations, eq(occupations.id, users.occupationId)).where(inArray(users.email, [at("placed"), at("unplaced"), at("numbered")]))
        expect(after).toEqual(expect.arrayContaining([
            { id: placed, departmentId: sales, role: "USER", occupation: "Cashier", employeeId: idA },
            { id: unplaced, departmentId: other, role: "USER", occupation: "Accountant", employeeId: null },
            expect.objectContaining({ departmentId: null, employeeId: idB }),
        ]))
        expect((await importPeople({ users: [] })).status).toBe(400)
    })

    it("lets them in with it only to choose their own password", async () => {
        const { status, body } = await login(at("asha"), TEMPORARY)
        expect(status).toBe(200)
        const auth = { Authorization: `Bearer ${body.accessToken as string}` }
        expect((await request(app).get("/users/assignable").set(auth)).status).toBe(403)
        expect((await request(app).post("/users/me/password").set(auth).send({ currentPassword: TEMPORARY, newPassword: "MyOwn12345" })).status).toBe(200)
        expect((await login(at("asha"), TEMPORARY)).status).toBe(401)
        expect((await login(at("asha"), "MyOwn12345")).status).toBe(200)
    })

    it("refuses a weak password, and a designation without a department", async () => {
        const person = { rowIndex: 2, email: at("dev"), firstName: "Dev", role: "USER" }
        expect((await importPeople({ password: "short", users: [person] })).status).toBe(400)
        expect((await importPeople({ password: TEMPORARY, users: [{ ...person, occupation: "Driver" }] })).status).toBe(400)
    })
})
