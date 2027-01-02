import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import sharp from "sharp"
import type { Application } from "express"
import { createId } from "@paralleldrive/cuid2"
import { and, eq, inArray, isNull } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, notifications, refreshTokens, stores, users } from "../../db/schema/core.js"
import { checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { checklistInstanceItems, checklistInstanceItemSubmissions, checklistInstances } from "../../db/schema/checklistInstance.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { dropScoreCache } from "../scores/scoreCache.js"
import { hashPassword } from "../../utils/password.js"
import { bootApp, PASSWORD } from "../../test/integrationHarness.js"
import { checklistReportService as dashboardReports } from "./checklistReport.service.js"
import { orgLocalDate } from "./checklistReportRange.js"
import { checklistReportService } from "../checklistReports/checklistReport.service.js"
import { attentionService } from "../exceptions/attention.service.js"
import { scoreService } from "../scores/score.service.js"
import { TEAM_CHECKS_COUNT_FROM } from "./teamCheckCredits.js"

const today = orgLocalDate(new Date())
const nextDay = (day: string) => new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10)
const storeId = createId()
const departmentId = createId()
const hrDepartmentId = createId()
const ids = { admin: createId(), pc: createId(), head: createId(), hr: createId(), filler: createId(), sita: createId(), ravi: createId() }
type Who = keyof typeof ids
const roleOf = { admin: "ADMIN", pc: "PC", head: "MANAGER", hr: "USER", filler: "USER", sita: "USER", ravi: "USER" } as const
const viewer: AccessTokenPayload = { sub: ids.admin, role: "ADMIN" }
const tokens = {} as Record<Who, string>
const made: string[] = []
let app: Application
let photo: Buffer
const pdf = Buffer.from("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n")

const call = (who: Who, method: "get" | "post" | "patch" | "delete", path: string) => request(app)[method](path).set("Authorization", `Bearer ${tokens[who]}`)
const create = async (extra: Record<string, unknown> = {}) => {
    const res = await call("admin", "post", "/checklist-definitions").send({
        name: `Uniform audit ${createId().slice(0, 6)}`,
        storeIds: [storeId], recurrence: "DAILY", startDate: today, activeWeekdays: [0, 1, 2, 3, 4, 5, 6],
        assigneeIds: [ids.filler], scoringMode: "POINTS",
        items: [{ label: "Uniform", itemType: "AUDIT", auditUserIds: [ids.sita, ids.ravi], accessories: ["Shirt", "Badge"] }],
        ...extra,
    })
    expect(res.status).toBe(201)
    made.push(res.body.data.id as string)
    const [run] = await db.select().from(checklistInstances).where(and(eq(checklistInstances.definitionId, res.body.data.id), isNull(checklistInstances.deletedAt)))
    return run!
}
const runNow = async (id: string) => (await db.select().from(checklistInstances).where(eq(checklistInstances.id, id)))[0]!
const checkOf = async (runId: string, who: Who) => {
    const [row] = await db.select({ id: checklistInstanceItemSubmissions.id }).from(checklistInstanceItemSubmissions)
        .innerJoin(checklistInstanceItems, eq(checklistInstanceItems.id, checklistInstanceItemSubmissions.itemId))
        .where(and(eq(checklistInstanceItems.instanceId, runId), eq(checklistInstanceItemSubmissions.userId, ids[who])))
    return `/checklist-instance-item-submissions/${row!.id}`
}
const upload = (path: string, file: Buffer, name: string, contentType: string, purpose?: string) => {
    const sent = call("filler", "post", `${path}/images`).field("captureMethod", "GALLERY")
    if (purpose) void sent.field("purpose", purpose)
    return sent.attach("images", file, { filename: name, contentType })
}
const check = async (runId: string, who: Who, hasBadge: boolean) => {
    const path = await checkOf(runId, who)
    expect((await call("filler", "patch", `${path}/accessories`).send({ accessories: [{ name: "Shirt", checked: true }, { name: "Badge", checked: hasBadge }] })).status).toBe(200)
    expect((await upload(path, photo, `${who}.jpg`, "image/jpeg")).status).toBe(201)
    expect((await call("filler", "patch", path).send({ isDone: true })).status).toBe(200)
}
const handIn = async (runId: string) => expect((await call("filler", "patch", `/checklist-instances/${runId}/submit`)).status).toBe(200)
const approve = (who: Who, runId: string) => call(who, "patch", `/checklist-instances/${runId}/verify`).send({ action: "APPROVE" })

/** Each person's compliance, off every place that shows it. They must always agree. */
const complianceOf = async (who: Who, day = today): Promise<number | null> => {
    await dropScoreCache()
    const scores = await scoreService.collect(viewer, day, nextDay(day), true, { storeId })
    const report = await checklistReportService.build(viewer, { from: day, to: day, storeId, groupBy: "person" })
    const cells = await attentionService.heatmap(viewer, day, day, { storeId })
    const shown = [
        scores.people.find((p) => p.id === ids[who])?.checklist.compliancePct ?? null,
        report.people.find((p) => p.userId === ids[who])?.compliancePct ?? null,
        cells.people.find((p) => p.userId === ids[who])?.compliancePct ?? null,
    ]
    expect(new Set(shown).size, JSON.stringify(shown)).toBe(1)
    return shown[0]!
}
const clear = () => made.length ? db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, made.splice(0))) : undefined

beforeAll(async () => {
    app = await bootApp()
    photo = await sharp({ create: { width: 640, height: 480, channels: 3, background: "#888888", noise: { type: "gaussian", mean: 128, sigma: 40 } } }).jpeg().toBuffer()
    const tag = createId().slice(0, 8)
    await db.insert(stores).values({ id: storeId, name: `Uniform store ${tag}` })
    await db.insert(departments).values([
        { id: departmentId, name: `Floor ${tag}`, shortName: `Floor ${tag}`, storeId },
        { id: hrDepartmentId, name: `HR ${tag}`, shortName: `HR ${tag}`, storeId },
    ])
    const passwordHash = await hashPassword(PASSWORD)
    for (const who of Object.keys(ids) as Who[]) {
        const email = `${who}.${tag}@itest.local`
        await db.insert(users).values({
            id: ids[who], email, passwordHash, firstName: who, role: roleOf[who], isActive: true, mustChangePassword: false, storeId,
            departmentId: who === "hr" ? hrDepartmentId : who === "admin" || who === "pc" ? null : departmentId,
        })
        tokens[who] = (await request(app).post("/auth/login").send({ email, password: PASSWORD })).body.accessToken as string
    }
})

afterAll(async () => {
    const userIds = Object.values(ids)
    await clear()
    await db.delete(notifications).where(inArray(notifications.recipientId, userIds))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, userIds))
    await db.delete(refreshTokens).where(inArray(refreshTokens.userId, userIds))
    await db.delete(users).where(inArray(users.id, userIds))
    await db.delete(departments).where(inArray(departments.id, [departmentId, hrDepartmentId]))
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("a uniform check", () => {
    it("lowers the compliance of whoever misses an item, not of whoever filled it in", async () => {
        await clear()
        const run = await create()
        await check(run.id, "sita", false)
        await check(run.id, "ravi", true)
        expect(await complianceOf("sita")).toBeNull()

        await handIn(run.id)
        expect(await complianceOf("sita")).toBe(50)
        expect(await complianceOf("ravi")).toBe(100)
        expect(await complianceOf("filler")).toBeNull()

        // No proof was given, so approving it changes nothing for them.
        expect((await approve("pc", run.id)).status).toBe(200)
        expect(await complianceOf("sita")).toBe(50)
    })

    it("adds up in the store and department figures, with no extra checklist due", async () => {
        const scope = { storeId }
        const [whole, byStore] = [await dashboardReports.complianceReport(scope, { from: today, to: today, groupBy: "day" }), await dashboardReports.byStoreReport(scope, { from: today, to: today })]
        expect(JSON.stringify(whole)).toContain('"complianceRate":75')
        expect(JSON.stringify(byStore)).toContain('"complianceRate":75')
        const scores = await scoreService.collect(viewer, today, nextDay(today), true, { storeId })
        expect(scores.total.checklist).toMatchObject({ due: 0, compliancePct: 75, timesChecked: 2, score: 75 })
        expect(scores.departments.find((d) => d.id === departmentId)?.checklist).toMatchObject({ due: 0, compliancePct: 75, timesChecked: 2 })
    })

    it("takes nothing off once someone else approves it with a prescription attached", async () => {
        await clear()
        const run = await create()
        const sita = await checkOf(run.id, "sita")
        expect((await upload(sita, pdf, "slip.pdf", "application/pdf")).status).toBe(400)
        expect((await upload(sita, photo, "clip.mp4", "video/mp4", "PROOF")).status).toBe(400)
        expect((await upload(sita, pdf, "slip.pdf", "application/pdf", "PROOF")).status).toBe(201)

        // The prescription is not the photo of the person.
        await call("filler", "patch", `${sita}/accessories`).send({ accessories: [{ name: "Shirt", checked: true }, { name: "Badge", checked: false }] })
        expect((await call("filler", "patch", sita).send({ isDone: true })).status).toBe(200)
        await check(run.id, "ravi", true)
        expect((await call("filler", "patch", `/checklist-instances/${run.id}/submit`)).status).toBe(400)
        expect((await upload(sita, photo, "sita.jpg", "image/jpeg")).status).toBe(201)
        await handIn(run.id)
        expect((await upload(sita, pdf, "late.pdf", "application/pdf", "PROOF")).status).toBe(400)

        const personNow = async () => {
            const items = (await call("pc", "get", `/checklist-instances/${run.id}`)).body.data.items as { submissions: { userId: { id: string }; images: unknown[]; proofs: { mimeType: string }[]; excused: boolean }[] }[]
            return items[0]!.submissions.find((s) => s.userId.id === ids.sita)!
        }
        expect(await complianceOf("sita")).toBe(50)
        expect(await personNow()).toMatchObject({ excused: false, proofs: [{ mimeType: "application/pdf" }] })
        expect((await personNow()).images).toHaveLength(1)

        expect((await approve("pc", run.id)).status).toBe(200)
        expect(await complianceOf("sita")).toBe(100)
        expect((await personNow()).excused).toBe(true)

        // Opening the approval again takes the acceptance back.
        expect((await call("pc", "patch", `/checklist-instances/${run.id}/reopen-approval`)).status).toBe(200)
        expect(await complianceOf("sita")).toBe(50)
    })

    it("counts for the person checked inside an ordinary checklist too", async () => {
        await clear()
        const run = await create({
            scoringMode: "RULE",
            items: [
                { label: "Floor clean?", itemType: "YES_NO", acceptableAnswers: ["YES"] },
                { label: "Uniform", itemType: "AUDIT", auditUserIds: [ids.sita, ids.ravi], accessories: ["Shirt", "Badge"] },
            ],
        })
        const [floor] = await db.select().from(checklistInstanceItems).where(and(eq(checklistInstanceItems.instanceId, run.id), eq(checklistInstanceItems.itemType, "YES_NO")))
        expect((await call("filler", "patch", `/checklist-instance-items/${floor!.id}`).send({ isDone: true, booleanAnswer: "YES" })).status).toBe(200)
        await check(run.id, "sita", false)
        await check(run.id, "ravi", false)
        await handIn(run.id)
        expect(await complianceOf("filler")).toBe(100)
        expect(await complianceOf("sita")).toBe(50)

        const report = (day: string) => checklistReportService.build(viewer, { from: day, to: day, storeId, groupBy: "person" })
        expect((await report(today)).totals).toMatchObject({ due: 1, compliancePct: 66.7, timesChecked: 2 })

        // A day from before the change keeps the old rule: one averaged answer in the store's total, and none for the person.
        const before = new Date(Date.parse(TEAM_CHECKS_COUNT_FROM) - 86_400_000).toISOString().slice(0, 10)
        await db.update(checklistInstances).set({ periodStart: new Date(before), periodEnd: new Date(before) }).where(eq(checklistInstances.id, run.id))
        const old = await report(before)
        expect(old.totals).toMatchObject({ compliancePct: 75, timesChecked: 0 })
        expect(old.people.map((p) => p.userId)).toEqual([ids.filler])
    })
})

describe("people picked to approve a uniform audit", () => {
    const told = async (who: Who, runId: string) => (await db.select().from(notifications).where(and(eq(notifications.recipientId, ids[who]), eq(notifications.checklistInstanceId, runId)))).length
    const waiting = async (who: Who) => ((await call(who, "get", "/checklist-instances/pending-verification")).body.data as { id: string }[]).map((r) => r.id)

    it("approve it themselves, and a PC still can, without waiting for the department head", async () => {
        await clear()
        const [first, second] = [await create({ reviewerIds: [ids.hr] }), await create({ reviewerIds: [ids.hr] })]
        for (const run of [first, second]) {
            await check(run.id, "sita", false)
            await check(run.id, "ravi", true)
            await handIn(run.id)
            expect(await runNow(run.id)).toMatchObject({ verificationStatus: "PENDING_APPROVAL", approvalStage: "PC" })
        }
        await expect.poll(async () => [await told("hr", first.id), await told("pc", first.id), await told("head", first.id)]).toEqual([1, 1, 0])
        expect((await waiting("hr")).sort()).toEqual([first.id, second.id].sort())
        expect(await waiting("sita")).toEqual([])

        expect((await approve("head", first.id)).status).toBe(403)
        expect((await approve("hr", first.id)).status).toBe(200)
        expect((await approve("pc", second.id)).status).toBe(200)
    })

    it("leave it with the department head when nobody is picked", async () => {
        const run = await create()
        await check(run.id, "sita", false)
        await check(run.id, "ravi", true)
        await handIn(run.id)
        expect(await runNow(run.id)).toMatchObject({ verificationStatus: "PENDING_APPROVAL", approvalStage: "HOD" })
        expect((await approve("hr", run.id)).status).toBe(403)
        expect((await approve("head", run.id)).status).toBe(200)
    })
})
