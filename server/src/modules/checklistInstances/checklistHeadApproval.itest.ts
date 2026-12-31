import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { createId } from "@paralleldrive/cuid2"
import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, departments, notifications, stores, users, type Role } from "../../db/schema/core.js"
import { checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { checklistInstanceAssignees, checklistInstanceItems, checklistInstanceReviewers, checklistInstances } from "../../db/schema/checklistInstance.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { bootApp, createTestUsers, removeTestUsers } from "../../test/integrationHarness.js"
import { reopenApproval, sendBack, submit, verify } from "./checklistInstanceActions.js"
import { getById, lateWithHead, pendingApprovalPreview } from "./checklistInstanceQueries.js"
import { addDays, orgLocalDate } from "./checklistReportRange.js"

const storeId = createId()
const [sales, headless] = [createId(), createId()]
const definitionId = createId()
const today = orgLocalDate(Date.now())
const made: string[] = []
const ids: Record<"admin" | "pc" | "head" | "seller" | "cleaner", string> = { admin: "", pc: "", head: "", seller: "", cleaner: "" }

const as = (who: keyof typeof ids, role: Role, departmentId?: string): AccessTokenPayload => ({ sub: ids[who], role, departmentId })
const admin = () => as("admin", "ADMIN")
const pc = () => as("pc", "PC")
const head = () => as("head", "MANAGER", sales)
const seller = () => as("seller", "USER", sales)

/** A run with every question answered, not sent in yet. */
const filledRun = async (userId: string, over: Partial<typeof checklistInstances.$inferInsert> = {}) => {
    const id = createId()
    made.push(id)
    await db.insert(checklistInstances).values({
        id, definitionId, title: "Shutter opening", recurrence: "DAILY", storeId, periodKey: id, scopeKey: id,
        periodStart: new Date(`${today}T00:00:00Z`), periodEnd: new Date(`${addDays(today, 1)}T00:00:00Z`), ...over,
    })
    await db.insert(checklistInstanceAssignees).values({ instanceId: id, userId })
    await db.insert(checklistInstanceItems).values({ instanceId: id, label: "Open?", itemType: "YES_NO", isDone: true, completedAt: new Date(), completedBy: userId, booleanAnswer: "YES" })
    return id
}
const stateOf = async (id: string) => {
    const [row] = await db.select({
        status: checklistInstances.verificationStatus, stage: checklistInstances.approvalStage,
        verifiedBy: checklistInstances.verifiedBy, hodApprovedBy: checklistInstances.hodApprovedBy,
    }).from(checklistInstances).where(eq(checklistInstances.id, id))
    return row
}
const waitsFor = async (user: AccessTokenPayload, id: string) => (await pendingApprovalPreview(user, 50)).data.some((run) => run.id === id)

beforeAll(async () => {
    await bootApp()
    const rows = await createTestUsers(["ADMIN", "PC", "MANAGER", "USER"])
    const [cleaner] = await createTestUsers(["USER"])
    Object.assign(ids, { admin: rows[0]!.id, pc: rows[1]!.id, head: rows[2]!.id, seller: rows[3]!.id, cleaner: cleaner!.id })
    await db.insert(stores).values({ id: storeId, name: `Head ${storeId}` })
    await db.insert(departments).values([sales, headless].map((id) => ({ id, name: `Head ${id}`, shortName: id, storeId })))
    await db.update(users).set({ departmentId: sales }).where(inArray(users.id, [ids.head, ids.seller]))
    await db.update(users).set({ departmentId: headless }).where(eq(users.id, ids.cleaner))
    await db.insert(checklistDefinitions).values({ id: definitionId, name: "Shutter opening", recurrence: "DAILY", startDate: new Date(`${addDays(today, -7)}T00:00:00Z`), createdBy: ids.admin })
})

afterAll(async () => {
    const people = Object.values(ids)
    await db.delete(notifications).where(inArray(notifications.recipientId, people))
    await db.delete(auditLogs).where(inArray(auditLogs.actorId, people))
    await db.delete(checklistDefinitions).where(eq(checklistDefinitions.id, definitionId))
    await removeTestUsers(people)
    await db.delete(departments).where(inArray(departments.id, [sales, headless]))
    await db.delete(stores).where(eq(stores.id, storeId))
})

describe("a department head's approval", () => {
    it("finishes their team's checklist and leaves nothing for the PC", async () => {
        const id = await filledRun(ids.seller)
        await submit(id, seller())
        expect(await stateOf(id)).toMatchObject({ status: "PENDING_APPROVAL", stage: "HOD" })
        await verify(id, { action: "APPROVE" }, head())
        expect(await stateOf(id)).toEqual({ status: "APPROVED", stage: null, verifiedBy: ids.head, hodApprovedBy: ids.head })
        expect(await waitsFor(pc(), id)).toBe(false)
    })

    it("goes back to the head, not the PC, when an admin reopens it", async () => {
        const id = await filledRun(ids.seller)
        await submit(id, seller())
        await verify(id, { action: "APPROVE" }, head())
        await reopenApproval(id, admin())
        expect(await stateOf(id)).toEqual({ status: "PENDING_APPROVAL", stage: "HOD", verifiedBy: null, hodApprovedBy: null })
        expect(await waitsFor(head(), id)).toBe(true)
    })

    it("is asked for again when a checklist the PC sent back under the old rule is sent in", async () => {
        const id = await filledRun(ids.seller, { verificationStatus: "REJECTED", rejectionCount: 1, hodApprovedBy: ids.head, hodApprovedAt: new Date() })
        await submit(id, seller())
        expect(await stateOf(id)).toMatchObject({ status: "PENDING_APPROVAL", stage: "HOD", hodApprovedBy: null })
    })
})

describe("a checklist that has a head to approve it", () => {
    it("is not the PC's to decide, even when they are picked as a reviewer", async () => {
        const id = await filledRun(ids.seller)
        await db.insert(checklistInstanceReviewers).values({ instanceId: id, userId: ids.pc })
        await submit(id, seller())
        expect(await waitsFor(pc(), id)).toBe(false)
        await expect(verify(id, { action: "APPROVE" }, pc())).rejects.toThrow("Only the department head or an admin")
        await expect(verify(id, { action: "REJECT", note: "No" }, pc())).rejects.toThrow("Only the department head or an admin")
        const [item] = await db.select({ id: checklistInstanceItems.id }).from(checklistInstanceItems).where(eq(checklistInstanceItems.instanceId, id))
        await expect(sendBack(id, { itemIds: [item!.id], note: "No" }, pc())).rejects.toThrow("Only the department head or an admin")
        expect((await getById(id, pc())).canDecide).toBe(false)
        expect((await getById(id, head())).canDecide).toBe(true)
        expect((await getById(id, admin())).canDecide).toBe(true)
    })

    it("shows the PC a late one to watch, not one still in time", async () => {
        const daysAgo = (days: number) => new Date(Date.now() - days * 86_400_000)
        const late = await filledRun(ids.seller, { verificationStatus: "PENDING_APPROVAL", approvalStage: "HOD", submittedAt: daysAgo(9) })
        const inTime = await filledRun(ids.seller, { verificationStatus: "PENDING_APPROVAL", approvalStage: "HOD", submittedAt: daysAgo(7) })
        const watched = await lateWithHead(pc())
        expect(watched.find((run) => run.id === late)).toMatchObject({ canDecide: false })
        expect(watched.some((run) => run.id === inTime)).toBe(false)
        expect(await waitsFor(pc(), late)).toBe(false)
        expect(await lateWithHead(head())).toEqual([])
    })
})

describe("a checklist its head can't approve", () => {
    it("waits for the PC when the department has no head", async () => {
        const id = await filledRun(ids.cleaner)
        await submit(id, as("cleaner", "USER", headless))
        expect(await stateOf(id)).toMatchObject({ stage: "PC" })
        expect(await waitsFor(pc(), id)).toBe(true)
        await verify(id, { action: "APPROVE" }, pc())
        expect(await stateOf(id)).toMatchObject({ status: "APPROVED", verifiedBy: ids.pc, hodApprovedBy: null })
    })

    it("waits for the PC when the head filled it in", async () => {
        const id = await filledRun(ids.head)
        await submit(id, head())
        expect(await stateOf(id)).toMatchObject({ stage: "PC" })
        await expect(verify(id, { action: "APPROVE" }, head())).rejects.toThrow()
        expect(await waitsFor(pc(), id)).toBe(true)
    })

    it("goes to the PC when the only head leaves while it waits", async () => {
        const id = await filledRun(ids.seller)
        await submit(id, seller())
        await db.update(users).set({ isActive: false }).where(eq(users.id, ids.head))
        try {
            expect(await waitsFor(pc(), id)).toBe(true)
            await verify(id, { action: "APPROVE" }, pc())
        } finally {
            await db.update(users).set({ isActive: true }).where(eq(users.id, ids.head))
        }
        expect(await stateOf(id)).toMatchObject({ status: "APPROVED", verifiedBy: ids.pc, hodApprovedBy: null })
    })

    it("stays with the PC when the head approved it under the old rule", async () => {
        const id = await filledRun(ids.seller, { verificationStatus: "PENDING_APPROVAL", approvalStage: "PC", submittedAt: new Date(), hodApprovedBy: ids.head, hodApprovedAt: new Date() })
        expect(await waitsFor(pc(), id)).toBe(true)
        await expect(verify(id, { action: "APPROVE" }, head())).rejects.toThrow("Only PC or an admin")
    })
})
