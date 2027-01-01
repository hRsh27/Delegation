import { and, eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { checklistInstanceAssignees, departments, users } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"

export const coordinatorAssigneeIds = async (userIds: string[]): Promise<Set<string>> => {
    if (!userIds.length) return new Set()
    const rows = await db.select({ id: users.id }).from(users).where(and(inArray(users.id, userIds), eq(users.role, "PC")))
    return new Set(rows.map((r) => r.id))
}

export const isCoordinatorRun = async (instanceId: string): Promise<boolean> => {
    const [row] = await db
        .select({ id: checklistInstanceAssignees.userId })
        .from(checklistInstanceAssignees)
        .innerJoin(users, eq(users.id, checklistInstanceAssignees.userId))
        .where(and(eq(checklistInstanceAssignees.instanceId, instanceId), eq(users.role, "PC")))
        .limit(1)
    return !!row
}

/** A PC approves any run, but does not fill in another PC's for them. */
export const assertMayFillCoordinatorRun = async (instanceId: string, user: { role: string }) => {
    if (user.role !== "PC") return
    if (await isCoordinatorRun(instanceId)) throw AppError.forbidden("Only the PC it belongs to or an admin can fill this in.")
}

export const coordinatorReviewerIds = async (assigneeIds: string[]): Promise<string[]> => {
    const admins = await db.select({ id: users.id }).from(users).where(and(eq(users.role, "ADMIN"), eq(users.isActive, true)))
    const departmentRows = assigneeIds.length
        ? await db.select({ departmentId: users.departmentId, reportsToId: departments.reportsToId }).from(users).leftJoin(departments, eq(departments.id, users.departmentId)).where(inArray(users.id, assigneeIds))
        : []
    const departmentIds = [...new Set(departmentRows.flatMap((r) => [r.departmentId, r.reportsToId]).filter((d): d is string => !!d))]
    const heads = departmentIds.length
        ? await db.select({ id: users.id }).from(users).where(and(inArray(users.role, ["MANAGER", "SENIOR"]), inArray(users.departmentId, departmentIds), eq(users.isActive, true)))
        : []
    return [...new Set([...admins.map((a) => a.id), ...heads.map((h) => h.id)])]
}
