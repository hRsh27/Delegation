import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { bootApp, createTestUsers, PASSWORD, removeTestUsers } from "../../test/integrationHarness.js"

let app: Application
let accounts: Awaited<ReturnType<typeof createTestUsers>>
const ROLES = ["ADMIN", "PC", "OWNER", "USER", "MANAGER"] as const
const [ADMIN, PC, OWNER, USER, MANAGER] = [0, 1, 2, 3, 4]
let tokens: string[]

const start = async (viewer: number, target: number) =>
    (await request(app).post("/view-as/start").set("Authorization", `Bearer ${tokens[viewer]}`).send({ userId: accounts[target]!.id })).status
const as = (viewer: number, target: number, method: "get" | "patch", path: string) =>
    request(app)[method](path).set("Authorization", `Bearer ${tokens[viewer]}`).set("X-View-As", accounts[target]!.id)

beforeAll(async () => {
    app = await bootApp()
    accounts = await createTestUsers([...ROLES])
    tokens = []
    for (const { email } of accounts) tokens.push((await request(app).post("/auth/login").send({ email, password: PASSWORD })).body.accessToken as string)
})

afterAll(async () => removeTestUsers((accounts ?? []).map((a) => a.id)))

describe("previewing the app as someone else", () => {
    it("is for Admin and PC, and a PC cannot open an Admin or the Owner", async () => {
        expect(await Promise.all([USER, MANAGER, OWNER, PC].map((t) => start(ADMIN, t)))).toEqual([200, 200, 200, 200])
        expect(await Promise.all([USER, MANAGER, ADMIN, OWNER].map((t) => start(PC, t)))).toEqual([200, 200, 403, 403])
        expect(await Promise.all([USER, MANAGER, OWNER].map((viewer) => start(viewer, PC)))).toEqual([403, 403, 403])
    })

    it("shows a PC what that person sees, and changes nothing", async () => {
        const me = await as(PC, USER, "get", "/users/me")
        expect(me.body.data.id).toBe(accounts[USER]!.id)
        expect((await as(PC, USER, "patch", "/users/me").send({ firstName: "Changed" })).status).toBe(403)
        expect((await as(PC, ADMIN, "get", "/users/me")).status).toBe(403)
        expect((await as(PC, OWNER, "get", "/users/me")).status).toBe(403)
    })

    it("ignores the preview of anyone else", async () => {
        expect((await as(MANAGER, USER, "get", "/users/me")).body.data.id).toBe(accounts[MANAGER]!.id)
        expect((await as(OWNER, USER, "get", "/users/me")).body.data.id).toBe(accounts[OWNER]!.id)
    })
})
