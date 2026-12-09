import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { and, eq, inArray, isNull } from "drizzle-orm"
import { db } from "../config/db.js"
import { env } from "../config/env.js"
import { auditLogs, notifications, refreshTokens, stores, users } from "../db/schema/core.js"
import { checklistDefinitions } from "../db/schema/checklistDefinition.js"
import { checklistInstanceItems, checklistInstances } from "../db/schema/checklistInstance.js"
import { hashPassword } from "../utils/password.js"
import { orgLocalDate } from "../modules/checklistInstances/checklistReportRange.js"
import { bootApp, PASSWORD } from "../test/integrationHarness.js"
import { generateInstanceForDefinition, loadDefinitionForGeneration } from "./checklistInstanceGenerator.job.js"

const DAY_MS = 24 * 60 * 60 * 1000
const today = orgLocalDate(new Date())
const shift = (key: string, days: number) => new Date(Date.parse(`${key}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
const localMorning = (key: string) => new Date(Date.parse(`${key}T10:00:00Z`) - env.CHECKLIST_TIMEZONE_OFFSET_MINUTES * 60_000)
const spanDays = (run: { periodStart: Date; periodEnd: Date }) => (run.periodEnd.getTime() - run.periodStart.getTime()) / DAY_MS

let app: Application
let token = ""
const storeIds = [createId(), createId()]
const workerIds: string[] = []
const userIds: string[] = []
const definitionIds: string[] = []

const payload = (ranges: { start: string; end: string; location?: string }[], extra: Record<string, unknown> = {}) => ({
    name: `Expo ${createId().slice(0, 6)}`,
    storeIds,
    recurrence: "DAILY",
    startDate: ranges[0]!.start,
    assigneeIds: workerIds,
    exhibitionRanges: ranges,
    includeOnLeave: true,
    items: [{ label: "Stall lights on?", itemType: "YES_NO" }],
    ...extra,
})

const create = async (body: Record<string, unknown>) => {
    const res = await request(app).post("/checklist-definitions").set("Authorization", `Bearer ${token}`).send(body)
    expect(res.status).toBe(201)
    definitionIds.push(res.body.data.id as string)
    return res.body.data as { id: string; version: number; exhibitionReset: string }
}

const update = async (id: string, body: Record<string, unknown>) => {
    const current = await request(app).get(`/checklist-definitions/${id}`).set("Authorization", `Bearer ${token}`)
    const res = await request(app).put(`/checklist-definitions/${id}`).set("Authorization", `Bearer ${token}`).send({ ...body, version: current.body.data.version })
    expect(res.status).toBe(200)
    return res.body.data as { exhibitionReset: string }
}

const liveRuns = (definitionId: string) =>
    db.select().from(checklistInstances).where(and(eq(checklistInstances.definitionId, definitionId), isNull(checklistInstances.deletedAt)))

const doneCount = async (instanceId: string) =>
    (await db.select().from(checklistInstanceItems).where(eq(checklistInstanceItems.instanceId, instanceId))).filter((i) => i.isDone).length

beforeAll(async () => {
    app = await bootApp()
    const tag = createId().slice(0, 8)
    await db.insert(stores).values(storeIds.map((id, i) => ({ id, name: `Expo store ${i + 1} ${tag}` })))
    const passwordHash = await hashPassword(PASSWORD)
    const admin = { id: createId(), email: `admin.${tag}@itest.local` }
    await db.insert(users).values({ ...admin, passwordHash, firstName: "Admin", role: "ADMIN", isActive: true, mustChangePassword: false })
    userIds.push(admin.id)
    for (const storeId of storeIds) {
        const id = createId()
        await db.insert(users).values({ id, email: `worker.${createId().slice(0, 6)}.${tag}@itest.local`, passwordHash, firstName: "Worker", role: "USER", isActive: true, mustChangePassword: false, storeId })
        workerIds.push(id)
        userIds.push(id)
    }
    const login = await request(app).post("/auth/login").send({ email: admin.email, password: PASSWORD })
    token = login.body.accessToken as string
})

afterAll(async () => {
    if (definitionIds.length) await db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, definitionIds))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, userIds))
    await db.delete(notifications).where(inArray(notifications.recipientId, userIds))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds))
    await db.delete(users).where(inArray(users.id, userIds))
    await db.delete(stores).where(inArray(stores.id, storeIds))
})

describe("exhibition checklist that resets every day", () => {
    it("keeps one run per exhibition unless told otherwise, and keeps the choice when an edit leaves it out", async () => {
        const ranges = [{ start: today, end: shift(today, 2) }]
        const made = await create(payload(ranges))
        expect(made.exhibitionReset).toBe("EXHIBITION")
        expect((await update(made.id, payload(ranges, { exhibitionReset: "DAILY" }))).exhibitionReset).toBe("DAILY")
        expect((await update(made.id, payload(ranges))).exhibitionReset).toBe("DAILY")
    })

    it("gives every picked exhibition day a fresh one-day run and none on the days between", async () => {
        const first = { start: shift(today, -1), end: shift(today, 1), location: "Pune" }
        const second = { start: shift(today, 3), end: shift(today, 5), location: "Nashik" }
        const dayOff = new Date(`${shift(today, 5)}T00:00:00Z`).getUTCDay()
        const activeWeekdays = [0, 1, 2, 3, 4, 5, 6].filter((d) => d !== dayOff)
        const { id } = await create(payload([first, second], { exhibitionReset: "DAILY", activeWeekdays }))
        const definition = (await loadDefinitionForGeneration(id))!
        for (let day = -1; day <= 6; day++) await generateInstanceForDefinition(definition, localMorning(shift(today, day)))

        const runs = await liveRuns(id)
        const keys = [...new Set(runs.map((r) => r.periodKey))].sort()
        expect(keys).toEqual([shift(today, -1), today, shift(today, 1), shift(today, 3), shift(today, 4)])
        expect(runs).toHaveLength(keys.length * storeIds.length)
        expect(runs.every((r) => spanDays(r) === 1)).toBe(true)
        expect(runs.filter((r) => r.periodKey <= first.end).every((r) => r.title.includes("Pune"))).toBe(true)
        expect(runs.filter((r) => r.periodKey >= second.start).every((r) => r.title.includes("Nashik"))).toBe(true)
    })

    it("switching mid-exhibition moves a started run to today with its answers and starts the rest fresh", async () => {
        const ranges = [{ start: shift(today, -1), end: shift(today, 2) }]
        const { id } = await create(payload(ranges))
        const before = await liveRuns(id)
        expect(before).toHaveLength(storeIds.length)
        expect(before.every((r) => r.periodKey === ranges[0]!.start && spanDays(r) === 4)).toBe(true)

        const started = before.find((r) => r.storeId === storeIds[0])!
        await db.update(checklistInstanceItems).set({ isDone: true, booleanAnswer: "YES", completedAt: new Date() }).where(eq(checklistInstanceItems.instanceId, started.id))

        await update(id, payload(ranges, { exhibitionReset: "DAILY" }))
        const after = await liveRuns(id)
        expect(after.every((r) => r.periodKey === today && spanDays(r) === 1)).toBe(true)
        expect(after.map((r) => r.storeId).sort()).toEqual([...storeIds].sort())
        const moved = after.find((r) => r.storeId === storeIds[0])!
        expect(moved.id).toBe(started.id)
        expect(await doneCount(moved.id)).toBe(1)
        const fresh = after.find((r) => r.storeId === storeIds[1])!
        expect(await doneCount(fresh.id)).toBe(0)

        await generateInstanceForDefinition((await loadDefinitionForGeneration(id))!, localMorning(shift(today, 1)))
        const tomorrow = (await liveRuns(id)).filter((r) => r.periodKey === shift(today, 1))
        expect(tomorrow).toHaveLength(storeIds.length)
        for (const run of tomorrow) expect(await doneCount(run.id)).toBe(0)
    })

    it("switching back folds the day's runs into one run for the whole exhibition", async () => {
        const ranges = [{ start: shift(today, -1), end: shift(today, 2) }]
        const { id } = await create(payload(ranges, { exhibitionReset: "DAILY" }))
        expect((await liveRuns(id)).every((r) => r.periodKey === today)).toBe(true)

        await update(id, payload(ranges, { exhibitionReset: "EXHIBITION" }))
        const runs = await liveRuns(id)
        expect(runs).toHaveLength(storeIds.length)
        expect(runs.every((r) => r.periodKey === ranges[0]!.start && spanDays(r) === 4)).toBe(true)
    })
})
