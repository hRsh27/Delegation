import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { departments, stores, users } from "../../db/schema/core.js"
import { checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { checklistInstanceAssignees, checklistInstanceItems, checklistInstances } from "../../db/schema/checklistInstance.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { assertThrowawayDatabase, createTestUsers, removeTestUsers } from "../../test/integrationHarness.js"
import { settingsService } from "../settings/settings.service.js"
import { scoreExplorerService } from "../scores/scoreExplorer.service.js"
import { periodReport } from "../checklistInstances/checklistInstanceReports.js"
import { orgDay } from "./attention.service.js"
import { teamPerformanceService } from "./teamPerformance.service.js"
import { teamWindows } from "./teamPerformance.js"

const DAY_MS = 86_400_000
const storeId = createId()
// The second department reports to the first; the third stands alone.
const [lead, under, other] = [createId(), createId(), createId()]
const definitionId = createId()
let ids: string[] = []
let admin: AccessTokenPayload
let head: AccessTokenPayload
let otherHead: AccessTokenPayload

const run = async (userId: string, day: string, filled: boolean) => {
    const id = createId()
    const periodStart = new Date(`${day}T00:00:00.000Z`)
    await db.insert(checklistInstances).values({
        id, definitionId, title: "Opening", recurrence: "MONTHLY", storeId, scoringMode: "RULE", periodKey: day, scopeKey: userId, periodStart, periodEnd: new Date(periodStart.getTime() + DAY_MS), generatedAt: new Date(),
        ...(filled ? { verificationStatus: "APPROVED" as const, submittedAt: periodStart } : {}),
    })
    await db.insert(checklistInstanceAssignees).values({ instanceId: id, userId })
    await db.insert(checklistInstanceItems).values({ id: createId(), instanceId: id, label: "Question", order: 0, isDone: filled })
}

beforeAll(async () => {
    assertThrowawayDatabase()
    await settingsService.init()
    ids = (await createTestUsers(["ADMIN", "MANAGER", "SENIOR", "USER", "AGENT"])).map((r) => r.id)
    await db.insert(stores).values({ id: storeId, name: `Teams ${storeId}` })
    for (const [id, reportsToId] of [[lead, null], [under, lead], [other, null]] as const) {
        await db.insert(departments).values({ id, name: `Teams ${id}`, shortName: "Teams", storeId, reportsToId })
    }
    for (const [userId, departmentId] of [[ids[1]!, lead], [ids[2]!, other], [ids[3]!, under], [ids[4]!, other]] as const) {
        await db.update(users).set({ departmentId }).where(eq(users.id, userId))
    }
    admin = { sub: ids[0]!, role: "ADMIN" }
    head = { sub: ids[1]!, role: "MANAGER", departmentId: lead }
    otherHead = { sub: ids[2]!, role: "SENIOR", departmentId: other }
    await db.insert(checklistDefinitions).values({ id: definitionId, name: "Opening", recurrence: "MONTHLY", startDate: new Date("2026-01-01T00:00:00.000Z"), createdBy: ids[0]! })
    const { month } = teamWindows("last", orgDay(Date.now()))
    // A Wednesday: an unfinished run due on a Sunday is left out of the scores.
    const day = [...Array(7).keys()].map((i) => new Date(Date.parse(month.from) + i * DAY_MS)).find((d) => d.getUTCDay() === 3)!.toISOString().slice(0, 10)
    await run(ids[1]!, day, true)
    await run(ids[3]!, day, false)
    await run(ids[4]!, day, true)
})

afterAll(async () => {
    await db.delete(checklistInstances).where(eq(checklistInstances.definitionId, definitionId))
    await db.delete(checklistDefinitions).where(eq(checklistDefinitions.id, definitionId))
    await removeTestUsers(ids)
    await db.update(departments).set({ reportsToId: null }).where(eq(departments.id, under))
    await db.delete(departments).where(inArray(departments.id, [lead, under, other]))
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("team performance", () => {
    it("counts a reporting department in the team of the department it reports to", async () => {
        const { teams } = await teamPerformanceService.list(admin, "last")
        const mine = teams.find((t) => t.id === lead)!
        expect(mine.month).toMatchObject({ filled: 1, missed: 1, completionPct: 50 })
        expect(mine.heads.map((h) => h.userId)).toEqual([ids[1]])
        expect(mine.people.map((p) => p.userId)).toEqual([ids[1], ids[3]])
        expect(teams.some((t) => t.id === under)).toBe(false)
    })

    it("gives the same completion as Scores", async () => {
        const { teams, windows } = await teamPerformanceService.list(admin, "last")
        const scores = await scoreExplorerService.explorer(admin, { ...windows.month, view: "department" })
        for (const id of [lead, other]) {
            expect(teams.find((t) => t.id === id)!.month.completionPct).toBe(scores.rows.find((r) => r.id === id)!.checklist.completion)
        }
    })

    it("shows a head only their own team, and nobody else anything", async () => {
        expect((await teamPerformanceService.list(head, "last")).teams.map((t) => t.id)).toEqual([lead])
        expect((await teamPerformanceService.list(otherHead, "last")).teams.map((t) => t.id)).toEqual([other])
        await expect(teamPerformanceService.list({ sub: ids[3]!, role: "USER", departmentId: under }, "last")).rejects.toThrow()
    })

    it("lists a checklist under each department that fills it, with only that department's runs", async () => {
        const { month } = teamWindows("last", orgDay(Date.now()))
        const split = (await periodReport(admin, month.from, month.to, undefined, undefined, "department")).rows.filter((r) => r.definitionId === definitionId)
        const whole = (await periodReport(admin, month.from, month.to, undefined, undefined, "checklist")).rows.find((r) => r.definitionId === definitionId)!
        const { teams } = await teamPerformanceService.list(admin, "last")
        expect(split.map((r) => r.departmentId).sort()).toEqual([lead, other].sort())
        for (const row of split) expect(row.completion).toBe(teams.find((t) => t.id === row.departmentId)!.month.completionPct)
        expect(split.reduce((n, r) => n + r.due, 0)).toBe(whole.due)
        expect((await periodReport(head, month.from, month.to, undefined, undefined, "department")).rows.map((r) => r.departmentId)).toEqual([lead])
    })
})
