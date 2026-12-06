import { and, count, desc, eq } from "drizzle-orm"
import { db } from "../../config/db.js"
import { accessRequests, users, type AccessRequestStatus } from "../../db/schema/core.js"
import { AppError } from "../../utils/AppError.js"
import { hashPassword } from "../../utils/password.js"
import { auditService } from "../audit/audit.service.js"
import { notifySafely } from "../notifications/notificationCore.js"
import { userService } from "../users/user.service.js"
import { mailAccessDecision, notifyAccessRequested } from "./accessRequestNotifications.js"
import type { ApproveAccessInput, RequestAccessInput } from "./accessRequest.validation.js"

const LIST_LIMIT = 200

const publicColumns = {
    id: accessRequests.id,
    email: accessRequests.email,
    firstName: accessRequests.firstName,
    lastName: accessRequests.lastName,
    phone: accessRequests.phone,
    note: accessRequests.note,
    status: accessRequests.status,
    reviewedAt: accessRequests.reviewedAt,
    reviewNote: accessRequests.reviewNote,
    userId: accessRequests.userId,
    createdAt: accessRequests.createdAt,
}

const fullName = (r: { firstName: string; lastName: string | null }) => [r.firstName, r.lastName].filter(Boolean).join(" ")

const pendingFor = async (email: string) => {
    const [row] = await db.select({ id: accessRequests.id }).from(accessRequests)
        .where(and(eq(accessRequests.email, email), eq(accessRequests.status, "PENDING"))).limit(1)
    return row
}

const loadPending = async (id: string) => {
    const [row] = await db.select().from(accessRequests).where(eq(accessRequests.id, id)).limit(1)
    if (!row) throw AppError.notFound("Access request not found")
    if (row.status !== "PENDING" || !row.passwordHash) throw AppError.conflict("This request was already handled.")
    return { ...row, passwordHash: row.passwordHash }
}

const claim = async (id: string, status: Exclude<AccessRequestStatus, "PENDING">, actorId: string, reviewNote: string | null) => {
    const [written] = await db.update(accessRequests)
        .set({ status, reviewedById: actorId, reviewedAt: new Date(), reviewNote, updatedAt: new Date() })
        .where(and(eq(accessRequests.id, id), eq(accessRequests.status, "PENDING")))
    if (written.affectedRows === 0) throw AppError.conflict("This request was already handled.")
}

export const accessRequestService = {
    async request(input: RequestAccessInput) {
        const email = input.email
        const [account] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
        if (account) return

        const passwordHash = await hashPassword(input.password)
        const fields = { firstName: input.firstName, lastName: input.lastName, phone: input.phone ?? null, note: input.note, passwordHash, updatedAt: new Date() }
        const existing = await pendingFor(email)
        if (existing) {
            await db.update(accessRequests).set(fields).where(eq(accessRequests.id, existing.id))
            return
        }
        await db.insert(accessRequests).values({ email, ...fields })
        await notifySafely(() => notifyAccessRequested(fullName(input), email))
    },

    async list(status: AccessRequestStatus) {
        return db.select(publicColumns).from(accessRequests)
            .where(eq(accessRequests.status, status))
            .orderBy(desc(accessRequests.createdAt))
            .limit(LIST_LIMIT)
    },

    async pendingCount() {
        const [row] = await db.select({ n: count() }).from(accessRequests).where(eq(accessRequests.status, "PENDING"))
        return row?.n ?? 0
    },

    async approve(id: string, input: ApproveAccessInput, actorId: string) {
        const request = await loadPending(id)
        await claim(id, "APPROVED", actorId, null)
        try {
            const user = await userService.createWithHash({
                email: request.email,
                firstName: request.firstName,
                lastName: request.lastName,
                phone: request.phone,
                role: input.role,
                customRoleId: input.customRoleId,
                departmentId: input.departmentId,
                storeId: input.storeId,
                reportsToId: input.reportsToId,
            }, request.passwordHash, actorId, false)
            await db.update(accessRequests).set({ userId: user.id, passwordHash: null, updatedAt: new Date() }).where(eq(accessRequests.id, id))
            await auditService.record({ entityType: "AccessRequest", entityId: id, action: "APPROVE", actorId, after: { email: request.email, userId: user.id, role: input.role } })
            await notifySafely(() => mailAccessDecision("approved", request.email, request.firstName))
            return user
        } catch (err) {
            await db.update(accessRequests)
                .set({ status: "PENDING", reviewedById: null, reviewedAt: null, updatedAt: new Date() })
                .where(eq(accessRequests.id, id))
            throw err
        }
    },

    async decline(id: string, note: string | null, actorId: string) {
        const request = await loadPending(id)
        await claim(id, "DECLINED", actorId, note)
        await db.update(accessRequests).set({ passwordHash: null }).where(eq(accessRequests.id, id))
        await auditService.record({ entityType: "AccessRequest", entityId: id, action: "DECLINE", actorId, after: { email: request.email, note } })
        await notifySafely(() => mailAccessDecision("declined", request.email, request.firstName, note))
    },
}
