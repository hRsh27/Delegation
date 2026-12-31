import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, notifications, refreshTokens, users, type Role } from "../../db/schema/core.js"
import { taskComments, tasks, taskStatusUpdates } from "../../db/schema/task.js"
import { ticketComments, tickets } from "../../db/schema/ticket.js"
import { hashPassword } from "../../utils/password.js"
import { bootApp, PASSWORD } from "../../test/integrationHarness.js"

let app: Application
const departmentId = createId()
const taskId = createId()
const ticketId = createId()
const people: Record<string, string> = {}
const tokens: Record<string, string> = {}

const SPEC: { key: string; role: Role }[] = [
    { key: "raiser", role: "USER" }, { key: "worker", role: "USER" }, { key: "outsider", role: "USER" }, { key: "pc", role: "PC" },
]

const as = (key: string, req: request.Test) => req.set("Authorization", `Bearer ${tokens[key]}`)
const toldTo = async (key: string, type: string) =>
    (await db.select().from(notifications).where(eq(notifications.recipientId, people[key]!))).filter((n) => n.type === type).map((n) => n.message)

beforeAll(async () => {
    app = await bootApp()
    const tag = createId().slice(0, 8)
    await db.insert(departments).values({ id: departmentId, name: `Remarks-${tag}`, shortName: `Remarks-${tag}` })
    const passwordHash = await hashPassword(PASSWORD)
    for (const { key, role } of SPEC) {
        const id = createId()
        const email = `${key}.${tag}@itest.local`
        await db.insert(users).values({ id, email, passwordHash, firstName: key, role, isActive: true, mustChangePassword: false, departmentId: key === "outsider" ? null : departmentId })
        people[key] = id
        tokens[key] = (await request(app).post("/auth/login").send({ email, password: PASSWORD })).body.accessToken as string
    }
    await db.insert(tasks).values({ id: taskId, title: "Repair the shutter", userId: people.raiser!, assigneeId: people.worker!, departmentId, status: "in_progress" })
    await db.insert(tickets).values({ id: ticketId, title: "Printer is stuck", description: "It stops", userId: people.raiser!, assigneeId: people.worker!, departmentId, status: "IN_PROGRESS" })
})

afterAll(async () => {
    await db.delete(taskComments).where(eq(taskComments.taskId, taskId))
    await db.delete(ticketComments).where(eq(ticketComments.ticketId, ticketId))
    await db.delete(taskStatusUpdates).where(eq(taskStatusUpdates.taskId, taskId))
    await db.delete(notifications).where(inArray(notifications.recipientId, Object.values(people)))
    await db.delete(auditLogs).where(inArray(auditLogs.entityId, [taskId, ticketId]))
    await db.delete(tasks).where(eq(tasks.id, taskId))
    await db.delete(tickets).where(eq(tickets.id, ticketId))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, Object.values(people)))
    await db.delete(users).where(inArray(users.id, Object.values(people)))
    await db.delete(departments).where(eq(departments.id, departmentId))
})

describe.each([
    { kind: "delegation", path: `/tasks/${taskId}`, type: "TASK_COMMENT", title: "Repair the shutter" },
    { kind: "ticket", path: `/tickets/${ticketId}`, type: "TICKET_COMMENT", title: "Printer is stuck" },
])("remarks on a $kind", ({ path, type, title }) => {
    const write = (key: string, body: string) => as(key, request(app).post(`${path}/comments`)).send({ body })

    it("come back with it, and tell the others who wrote what", async () => {
        expect((await write("pc", "When will it be ready?")).status).toBe(201)
        expect((await write("worker", "By tomorrow")).status).toBe(201)

        const { comments } = (await as("raiser", request(app).get(path))).body.data as { comments: { body: string; author: { firstName: string } }[] }
        expect(comments.map((c) => `${c.author.firstName}: ${c.body}`).sort()).toEqual(["pc: When will it be ready?", "worker: By tomorrow"])

        expect(await toldTo("worker", type)).toEqual([`pc on "${title}": When will it be ready?`])
        expect(await toldTo("pc", type)).toEqual([`worker on "${title}": By tomorrow`])
        expect((await toldTo("raiser", type))).toHaveLength(2)
    })

    it("can't be written by someone who can't open it, or left empty", async () => {
        expect((await write("outsider", "Hello")).status).toBeGreaterThanOrEqual(403)
        expect((await write("worker", "   ")).status).toBe(400)
    })
})

describe("a photo sent with a remark", () => {
    const read = async () => (await as("raiser", request(app).get(`/tasks/${taskId}`))).body.data as {
        attachments: { id: string }[]
        comments: { body: string; attachments: { id: string; originalFilename: string }[] }[]
    }

    it("keeps the order they were picked in", async () => {
        const names = ["c.pdf", "a.pdf", "d.pdf", "b.pdf"]
        const req = as("raiser", request(app).post(`/tasks/${taskId}/comments`)).field("body", "Four bills")
        for (const name of names) req.attach("files", Buffer.from(`%PDF-1.4 ${name}`), { filename: name, contentType: "application/pdf" })
        expect((await req).status).toBe(201)

        const { comments } = await read()
        const files = comments.find((c) => c.body === "Four bills")!.attachments
        expect(files.map((f) => f.originalFilename)).toEqual(names)
        for (const { id } of files) await as("raiser", request(app).delete(`/task-attachments/${id}`))
    })

    it("needs no words, shows under the remark, and goes from both places when removed", async () => {
        const sent = await as("worker", request(app).post(`/tasks/${taskId}/comments`)).attach("files", Buffer.from("%PDF-1.4 test"), { filename: "bill.pdf", contentType: "application/pdf" })
        expect(sent.status).toBe(201)

        const before = await read()
        const file = before.comments.flatMap((c) => c.attachments)[0]!
        expect(file.originalFilename).toBe("bill.pdf")
        expect(before.attachments.map((a) => a.id)).toEqual([file.id])
        expect(await toldTo("raiser", "TASK_COMMENT")).toContain('worker on "Repair the shutter": added a file')

        expect((await as("worker", request(app).delete(`/task-attachments/${file.id}`))).status).toBe(200)
        const after = await read()
        expect(after.attachments).toEqual([])
        expect(after.comments.flatMap((c) => c.attachments)).toEqual([])
    })
})

describe("putting a delegation on hold", () => {
    const hold = (statusRemark?: string) => as("worker", request(app).patch(`/tasks/${taskId}`)).send({ status: "on_hold", statusRemark })

    it("needs a reason, and the list shows it until the work goes on", async () => {
        expect((await hold()).status).toBe(400)
        expect((await hold("Waiting for parts")).status).toBe(200)
        expect(await toldTo("raiser", "TASK_ON_HOLD")).toEqual(['"Repair the shutter" was put on hold: Waiting for parts'])

        const reason = async () => ((await as("raiser", request(app).get("/tasks?limit=50"))).body.data as { id: string; holdReason: string | null }[]).find((t) => t.id === taskId)?.holdReason
        expect(await reason()).toBe("Waiting for parts")
        await as("worker", request(app).patch(`/tasks/${taskId}`)).send({ status: "in_progress", statusRemark: "Parts came" })
        expect(await reason()).toBeNull()
    })
})
