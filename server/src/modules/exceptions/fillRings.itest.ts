import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { departments, stores, users } from "../../db/schema/core.js"
import { checklistDefinitionAssignees, checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { checklistInstanceAssignees, checklistInstanceItems, checklistInstances } from "../../db/schema/checklistInstance.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { assertThrowawayDatabase, createTestUsers, removeTestUsers } from "../../test/integrationHarness.js"
import { periodAround } from "../checklistReports/reportPeriods.js"
import { settingsService } from "../settings/settings.service.js"
import { orgDay } from "./attention.service.js"
import { fillRingsService } from "./fillRings.service.js"

type Recurrence = "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY"

const DAY_MS = 86_400_000
const storeId = createId()
const departmentIds = [createId(), createId()]
// A Wednesday in the middle of a quarter, long past.
const ON = "2026-08-12"
let admin: AccessTokenPayload
let head: AccessTokenPayload
let otherHead: AccessTokenPayload
let worker = ""
let userIds: string[] = []
const made: string[] = []

const define = async (name: string, recurrence: Recurrence, extra: Partial<typeof checklistDefinitions.$inferInsert> = {}) => {
    const id = createId()
    made.push(id)
    await db.insert(checklistDefinitions).values({ id, name, recurrence, startDate: new Date("2026-01-01T00:00:00.000Z"), createdBy: userIds[0]!, ...extra })
    await db.insert(checklistDefinitionAssignees).values({ definitionId: id, userId: worker })
    return id
}

const run = async (definitionId: string, title: string, recurrence: Recurrence, day: string, filled: boolean, scoringMode: "RULE" | "POINTS" = "RULE") => {
    const id = createId()
    const periodStart = new Date(`${day}T00:00:00.000Z`)
    await db.insert(checklistInstances).values({
        id, definitionId, title, recurrence, storeId, scoringMode, periodKey: day, scopeKey: "SHARED", periodStart, periodEnd: new Date(periodStart.getTime() + DAY_MS), generatedAt: new Date(),
        ...(filled ? { verificationStatus: "APPROVED" as const, submittedAt: periodStart } : {}),
    })
    await db.insert(checklistInstanceAssignees).values({ instanceId: id, userId: worker })
    await db.insert(checklistInstanceItems).values({ id: createId(), instanceId: id, label: "Question", order: 0, isDone: filled })
}

const ringsOf = async (viewer: AccessTokenPayload, on?: string) =>
    (await fillRingsService.list(viewer, on, {})).people.find((p) => p.userId === worker)?.rings

beforeAll(async () => {
    assertThrowawayDatabase()
    await settingsService.init()
    const rows = await createTestUsers(["ADMIN", "MANAGER", "SENIOR", "USER"])
    userIds = rows.map((r) => r.id)
    worker = userIds[3]!
    await db.insert(stores).values({ id: storeId, name: `Rings ${storeId}` })
    await db.insert(departments).values(departmentIds.map((id) => ({ id, name: `Rings ${id}`, shortName: "Rings", storeId })))
    for (const [userId, departmentId] of [[userIds[1]!, departmentIds[0]!], [userIds[2]!, departmentIds[1]!], [worker, departmentIds[0]!]] as const) {
        await db.update(users).set({ departmentId }).where(eq(users.id, userId))
    }
    admin = { sub: userIds[0]!, role: "ADMIN" }
    head = { sub: userIds[1]!, role: "MANAGER", departmentId: departmentIds[0]! }
    otherHead = { sub: userIds[2]!, role: "SENIOR", departmentId: departmentIds[1]! }

    const [daily, weekly, monthly, audit] = [await define("Opening", "DAILY"), await define("Week tidy", "WEEKLY"), await define("Stock count", "MONTHLY"), await define("Audit", "WEEKLY", { scoringMode: "POINTS" })]
    await run(daily, "Opening", "DAILY", ON, false)
    await run(daily, "Opening", "DAILY", "2026-08-11", true)
    await run(weekly, "Week tidy", "WEEKLY", "2026-08-14", true)
    await run(monthly, "Stock count", "MONTHLY", "2026-08-28", false)
    await run(audit, "Audit", "WEEKLY", "2026-08-13", false, "POINTS")
})

afterAll(async () => {
    await db.delete(checklistInstances).where(inArray(checklistInstances.definitionId, made))
    await db.delete(checklistDefinitions).where(inArray(checklistDefinitions.id, made))
    await removeTestUsers(userIds)
    await db.delete(departments).where(inArray(departments.id, departmentIds))
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("fill rings", () => {
    it("shows the weekly checklist as filled and the daily and monthly ones as missed", async () => {
        expect(await ringsOf(admin, ON)).toEqual({
            DAILY: { filled: 0, missed: 1, pending: 0, waiting: [{ name: "Opening", dueOn: ON, state: "missed" }] },
            WEEKLY: { filled: 1, missed: 0, pending: 0, waiting: [] },
            MONTHLY: { filled: 0, missed: 1, pending: 0, waiting: [{ name: "Stock count", dueOn: "2026-08-28", state: "missed" }] },
            QUARTERLY: { filled: 0, missed: 0, pending: 0, waiting: [] },
        })
    })

    it("counts only the day asked for in the daily ring", async () => {
        expect((await ringsOf(admin, "2026-08-11"))?.DAILY).toMatchObject({ filled: 1, missed: 0 })
    })

    it("keeps a head to their own department", async () => {
        expect(await ringsOf(head, ON)).toBeDefined()
        expect(await ringsOf(otherHead, ON)).toBeUndefined()
        await expect(fillRingsService.list({ sub: worker, role: "USER" }, ON)).rejects.toThrow()
    })

    it("shows a checklist that has not opened yet as pending", async () => {
        const today = orgDay(Date.now())
        const { to } = periodAround("week", today)
        await define("Sunday close", "WEEKLY", { staysOpen: true })
        const waiting = (await ringsOf(admin))?.WEEKLY.waiting ?? []
        expect(waiting.filter((w) => w.name === "Sunday close")).toEqual(to > today ? [{ name: "Sunday close", dueOn: to, state: "pending" }] : [])
    })
})
