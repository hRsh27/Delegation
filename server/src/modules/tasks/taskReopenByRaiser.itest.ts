import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { and, eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, notifications, refreshTokens, users, type Role } from "../../db/schema/core.js"
import { tasks, taskStatusUpdates } from "../../db/schema/task.js"
import { closeStaleTaskApprovals } from "../../jobs/taskAutoClose.job.js"
import { hashPassword } from "../../utils/password.js"
import { bootApp, PASSWORD } from "../../test/integrationHarness.js"

let app: Application
const departmentId = createId()
const people: Record<string, string> = {}
const tokens: Record<string, string> = {}
const createdTaskIds: string[] = []
const HOUR = 3_600_000

const SPEC: { key: string; role: Role }[] = [
    { key: "raiser", role: "USER" }, { key: "worker", role: "USER" }, { key: "head", role: "MANAGER" }, { key: "pc", role: "PC" },
]

const as = (key: string, req: request.Test) => req.set("Authorization", `Bearer ${tokens[key]}`)
const row = async (id: string) => (await db.select().from(tasks).where(eq(tasks.id, id)))[0]!

const handedIn = async (hoursAgo: number, over: Partial<typeof tasks.$inferInsert> = {}) => {
    const id = createId()
    createdTaskIds.push(id)
    const at = new Date(Date.now() - hoursAgo * HOUR)
    await db.insert(tasks).values({
        id, title: `Reopen ${id.slice(0, 6)}`, userId: people.raiser!, assigneeId: people.worker!, departmentId,
        status: "pending_approval", approvalStage: "HOD", submittedAt: at, createdAt: at, updatedAt: at, ...over,
    })
    return id
}

const reopen = (key: string, id: string, complaint = "Wrong size, please do it again") =>
    as(key, request(app).post(`/tasks/${id}/reopen`)).send({ complaint })

beforeAll(async () => {
    app = await bootApp()
    const tag = createId().slice(0, 8)
    await db.insert(departments).values({ id: departmentId, name: `Reopen-${tag}`, shortName: `Reopen-${tag}` })
    const passwordHash = await hashPassword(PASSWORD)
    for (const { key, role } of SPEC) {
        const id = createId()
        const email = `${key}.${tag}@itest.local`
        await db.insert(users).values({ id, email, passwordHash, firstName: key, role, isActive: true, mustChangePassword: false, departmentId })
        people[key] = id
        tokens[key] = (await request(app).post("/auth/login").send({ email, password: PASSWORD })).body.accessToken as string
    }
})

afterAll(async () => {
    await db.delete(taskStatusUpdates).where(inArray(taskStatusUpdates.taskId, createdTaskIds))
    await db.delete(notifications).where(inArray(notifications.recipientId, Object.values(people)))
    await db.delete(auditLogs).where(inArray(auditLogs.entityId, createdTaskIds))
    await db.delete(tasks).where(inArray(tasks.id, createdTaskIds))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, Object.values(people)))
    await db.delete(users).where(inArray(users.id, Object.values(people)))
    await db.delete(departments).where(eq(departments.id, departmentId))
})

describe("a delegation the raiser is not happy with", () => {
    it("is approved by itself after 24 hours, at either approval step, and not before", async () => {
        const [atHead, atPc, fresh] = [await handedIn(25), await handedIn(25, { approvalStage: "PC" }), await handedIn(23)]
        const promised = await handedIn(25, { autoCloseFrom: new Date(Date.now() + 10 * HOUR) })
        await closeStaleTaskApprovals(new Date(), 24)
        for (const id of [atHead, atPc]) expect(await row(id)).toMatchObject({ status: "done", verifiedBy: null, approvalStage: null })
        expect((await row(atHead)).autoClosedAt).not.toBeNull()
        expect((await row(fresh)).status).toBe("pending_approval")
        expect((await row(promised)).status).toBe("pending_approval")
    })

    it("goes back with the complaint, before and after approval, and the worker is told", async () => {
        const waiting = await handedIn(1)
        const approved = await handedIn(25)
        await closeStaleTaskApprovals(new Date(), 24)
        for (const id of [waiting, approved]) {
            const res = await reopen("raiser", id)
            expect(res.status).toBe(200)
            expect(await row(id)).toMatchObject({ status: "in_progress", raiserComplaint: "Wrong size, please do it again", approvalStage: null, verifiedAt: null, autoClosedAt: null })
            const told = await db.select().from(notifications).where(and(eq(notifications.taskId, id), eq(notifications.recipientId, people.worker!), eq(notifications.type, "TASK_REJECTED")))
            expect(told).toHaveLength(1)
        }
    })

    it("goes through the head and PC again after it is redone", async () => {
        const id = await handedIn(1, { autoCloseFrom: new Date(Date.now() + 10 * HOUR) })
        await reopen("raiser", id)
        const again = await as("worker", request(app).patch(`/tasks/${id}`)).send({ status: "pending_approval", statusRemark: "Printed again" })
        expect(again.status).toBe(200)
        expect(await row(id)).toMatchObject({ approvalStage: "HOD", autoCloseFrom: null, raiserComplaint: "Wrong size, please do it again" })
        expect((await as("head", request(app).patch(`/tasks/${id}/verify`)).send({ action: "APPROVE" })).status).toBe(200)
        expect((await as("pc", request(app).patch(`/tasks/${id}/verify`)).send({ action: "APPROVE" })).status).toBe(200)
        expect((await row(id)).status).toBe("done")
    })

    it("can be reopened by nobody else, not without a complaint, and not while it is open", async () => {
        const id = await handedIn(1)
        for (const key of ["worker", "head", "pc"]) expect((await reopen(key, id)).status).toBe(404)
        expect((await reopen("raiser", id, "  ")).status).toBe(400)
        const own = await handedIn(1, { assigneeId: people.raiser! })
        expect((await reopen("raiser", own)).status).toBe(403)
        const open = await handedIn(1, { status: "in_progress", approvalStage: null })
        expect((await reopen("raiser", open)).status).toBe(400)
    })
})
