import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { and, eq, inArray, isNull } from "drizzle-orm"
import { db } from "../config/db.js"
import { env } from "../config/env.js"
import type { AccessTokenPayload } from "../middleware/auth/auth.js"
import { auditLogs, departments, notifications, refreshTokens, stores, users } from "../db/schema/core.js"
import { checklistDefinitions } from "../db/schema/checklistDefinition.js"
import { checklistInstanceImages, checklistInstanceItems, checklistInstances } from "../db/schema/checklistInstance.js"
import { hashPassword } from "../utils/password.js"
import { orgLocalDate } from "../modules/checklistInstances/checklistReportRange.js"
import { bootApp, PASSWORD } from "../test/integrationHarness.js"
import { generateInstanceForDefinition, loadDefinitionForGeneration } from "./checklistInstanceGenerator.job.js"
import { notifyUnsubmittedInstances } from "./checklistDraftReminder.job.js"
import { notifyOverdueInstances } from "./checklistOverdueNotifier.job.js"
import { attentionService } from "../modules/exceptions/attention.service.js"
import { periodReport } from "../modules/checklistInstances/checklistInstanceReports.js"
import { checklistReportService } from "../modules/checklistReports/checklistReport.service.js"
import { checklistReportService as biReportService } from "../modules/checklistInstances/checklistReport.service.js"

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const today = orgLocalDate(new Date())
const shift = (key: string, days: number) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
const localAt = (key: string, hour: number) => new Date(Date.parse(`${key}T${String(hour).padStart(2, "0")}:00:00Z`) - env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000)

let app: Application
let adminToken = ""
let workerToken = ""
const storeId = createId()
const departmentId = createId()
const workerId = createId()
const userIds: string[] = []
const definitionIds: string[] = []

/** The last day before today that isn't a Sunday, when nothing is due. */
const lastWorkday = [1, 2].map((n) => shift(today, -n)).find((day) => new Date(`${day}T00:00:00Z`).getUTCDay() !== 0)!
let admin: AccessTokenPayload

/** A one-day checklist for the worker, made on the morning of `day`. Every question accepts only Yes. */
const runWith = async (questions: number, { photo = false, day = lastWorkday, cutoffTime }: { photo?: boolean; day?: string; cutoffTime?: string } = {}) => {
    const res = await request(app).post("/checklist-definitions").set("Authorization", `Bearer ${adminToken}`).send({
        name: `Closing round ${createId().slice(0, 6)}`,
        storeIds: [storeId],
        recurrence: "DAILY",
        startDate: day,
        cutoffTime,
        assigneeIds: [workerId],
        items: Array.from({ length: questions }, (_, i) => ({
            label: `Counter ${i + 1} locked?`, itemType: "YES_NO", acceptableAnswers: ["YES"], ...(photo ? { yesActions: ["REQUIRE_PHOTO"] } : {}),
        })),
    })
    expect(res.status).toBe(201)
    const definitionId = res.body.data.id as string
    definitionIds.push(definitionId)
    await generateInstanceForDefinition((await loadDefinitionForGeneration(definitionId))!, localAt(day, 10))
    const [run] = await db.select().from(checklistInstances).where(and(eq(checklistInstances.definitionId, definitionId), eq(checklistInstances.periodStart, new Date(day)), isNull(checklistInstances.deletedAt)))
    return run!
}

/** Answers the first `count` questions Yes, then dates the answers `hoursAgo`. The run's day is over, so the admin does it. */
const answer = async (instanceId: string, count: number, hoursAgo = 5) => {
    const items = await db.select().from(checklistInstanceItems).where(eq(checklistInstanceItems.instanceId, instanceId))
    for (const item of items.slice(0, count)) {
        const res = await request(app).patch(`/checklist-instance-items/${item.id}`).set("Authorization", `Bearer ${adminToken}`).send({ isDone: true, booleanAnswer: "YES" })
        expect(res.status).toBe(200)
    }
    await db.update(checklistInstanceItems).set({ completedAt: new Date(Date.now() - hoursAgo * HOUR_MS), completedBy: workerId })
        .where(inArray(checklistInstanceItems.id, items.slice(0, count).map((i) => i.id)))
}

const addPhotos = async (instanceId: string) => {
    const items = await db.select({ id: checklistInstanceItems.id }).from(checklistInstanceItems).where(eq(checklistInstanceItems.instanceId, instanceId))
    await db.insert(checklistInstanceImages).values(items.map(({ id }) => ({
        url: "/uploads/none.jpg", sizeBytes: 1, mimeType: "image/jpeg", captureMethod: "LIVE" as const, purpose: "CONDITIONAL_YES" as const, checklistInstanceItemId: id, uploadedBy: workerId,
    })))
}

const submit = (instanceId: string) => request(app).patch(`/checklist-instances/${instanceId}/submit`).set("Authorization", `Bearer ${workerToken}`)

const statusOf = async (instanceId: string) =>
    (await db.select().from(checklistInstances).where(eq(checklistInstances.id, instanceId)))[0]!

const noticesFor = async (instanceId: string) =>
    db.select({ type: notifications.type, title: notifications.title, message: notifications.message }).from(notifications)
        .where(and(eq(notifications.checklistInstanceId, instanceId), eq(notifications.recipientId, workerId)))

/** One checklist's figures on the Scores page, on both Checklist Fill grids and on the BI dashboard. */
const figuresOf = async (run: { id: string; definitionId: string }, day = lastWorkday) => {
    const scores = await checklistReportService.build(admin, { from: day, to: day, groupBy: "person", storeId }, undefined, { byDefinition: true })
    const byChecklist = await periodReport(admin, day, day, storeId)
    const bi = await biReportService.scoreRunsReport({ storeId }, { groupBy: "month", from: day, to: day, limit: 50 } as Parameters<typeof biReportService.scoreRunsReport>[1])
    const score = scores.definitions!.find((d) => d.definitionId === run.definitionId)!
    return {
        completion: score.completionPct,
        compliance: score.compliancePct,
        onTime: score.onTime,
        cell: byChecklist.rows.find((r) => r.definitionId === run.definitionId)!.cells[0]!,
        bi: bi.runs.find((r) => r.id === run.id)!,
    }
}

beforeAll(async () => {
    app = await bootApp()
    const tag = createId().slice(0, 8)
    await db.insert(stores).values({ id: storeId, name: `Drafts store ${tag}` })
    await db.insert(departments).values({ id: departmentId, name: `Accounts ${tag}`, shortName: `Accounts ${tag}`, storeId })
    const passwordHash = await hashPassword(PASSWORD)
    const boss = { id: createId(), email: `admin.${tag}@itest.local` }
    const worker = { id: workerId, email: `accounts.${tag}@itest.local` }
    await db.insert(users).values({ ...boss, passwordHash, firstName: "Admin", role: "ADMIN", isActive: true, mustChangePassword: false })
    await db.insert(users).values({ ...worker, passwordHash, firstName: "Accountant", role: "USER", isActive: true, mustChangePassword: false, storeId, departmentId })
    userIds.push(boss.id, worker.id)
    admin = { sub: boss.id, role: "ADMIN", departmentId: null } as unknown as AccessTokenPayload
    adminToken = (await request(app).post("/auth/login").send({ email: boss.email, password: PASSWORD })).body.accessToken as string
    workerToken = (await request(app).post("/auth/login").send({ email: worker.email, password: PASSWORD })).body.accessToken as string
})

afterAll(async () => {
    if (definitionIds.length) await db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, definitionIds))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, userIds))
    await db.delete(notifications).where(inArray(notifications.recipientId, userIds))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds))
    await db.delete(users).where(inArray(users.id, userIds))
    await db.delete(departments).where(eq(departments.id, departmentId))
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("a checklist nobody submitted", () => {
    it("scores 0 and 0 while its photos are missing, and stays a draft that can still be finished", async () => {
        const run = await runWith(2, { photo: true })
        await answer(run.id, 2)

        const before = await figuresOf(run)
        expect(before).toMatchObject({ completion: 0, compliance: 0, onTime: 0, cell: { state: "missed", drafts: 1, done: 0, total: 2 } })
        expect(before.bi).toMatchObject({ completionRate: 0, complianceRate: 0 })
        expect((await submit(run.id)).status).toBe(400)
        expect((await statusOf(run.id)).verificationStatus).toBe("NOT_SUBMITTED")

        await addPhotos(run.id)
        expect((await submit(run.id)).status).toBe(200)
        expect(await figuresOf(run)).toMatchObject({ completion: 100, compliance: 100, onTime: 0, cell: { state: "late", done: 2, total: 2 } })
    })

    it("is not complete when only the submit was forgotten, though its answers keep their marks", async () => {
        const run = await runWith(2)
        await answer(run.id, 2)
        expect(await figuresOf(run)).toMatchObject({ completion: 0, compliance: 100, cell: { state: "missed", drafts: 1, done: 2, total: 2 } })
    })

    it("tells an unfinished one from a draft", async () => {
        const run = await runWith(2)
        await answer(run.id, 1)
        const { completion, compliance, cell } = await figuresOf(run)
        expect({ completion, compliance }).toEqual({ completion: 0, compliance: 50 })
        expect(cell).toMatchObject({ state: "missed", done: 1, total: 2 })
        expect(cell).not.toHaveProperty("drafts")
    })

    it("shows as a missed draft on the person's day, and never counts as filled", async () => {
        const { people } = await attentionService.heatmap(admin, lastWorkday, lastWorkday, { storeId })
        const cell = people.find((p) => p.userId === workerId)!.cells[0]!
        // One was submitted late, one is a draft, one was left unfinished.
        expect(cell).toMatchObject({ state: "partial", total: 3, missed: 2, drafts: 1, done: 1, late: 1 })
    })

    it("is told apart from an unfilled one in the person's list for today", async () => {
        const [owing, unfilled] = [await runWith(1, { photo: true, day: today, cutoffTime: "00:01" }), await runWith(1, { day: today, cutoffTime: "00:01" })]
        await answer(owing.id, 1, 0)
        const { runs } = await attentionService.person(admin, workerId)
        const stateOf = (id: string) => runs.find((r) => r.id === id)?.state
        expect([stateOf(owing.id), stateOf(unfilled.id)]).toEqual(["draft", "missed"])
    })

    it("keeps its on-time mark from the first time it was submitted, not from the last answer", async () => {
        const run = await runWith(1)
        await answer(run.id, 1)
        expect((await statusOf(run.id)).completedFirstAt).toBeNull()
        await submit(run.id)
        expect((await statusOf(run.id)).completedFirstAt).not.toBeNull()
    })

    it("tells the person what is left: the photos, or only the submit", async () => {
        const owing = await runWith(2, { photo: true })
        const ready = await runWith(1)
        await answer(owing.id, 2)
        await answer(ready.id, 1)
        await notifyUnsubmittedInstances()
        await notifyOverdueInstances()

        const photo = await noticesFor(owing.id)
        expect(photo.map((n) => n.title).sort()).toEqual(["Checklist not submitted", "Submit your checklist"])
        for (const { message } of photo) expect(message).toContain("2 questions still need their photos. Add them, then submit.")
        for (const { message } of await noticesFor(ready.id)) expect(message).toContain("You forgot to submit it.")

        await notifyUnsubmittedInstances()
        await notifyOverdueInstances()
        expect(await noticesFor(owing.id)).toHaveLength(2)
    })
})
