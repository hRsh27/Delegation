import { and, eq, inArray, notInArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { checklistInstanceReviewers, checklistInstances, users } from "../../db/schema/index.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { isAdminOrPc, isDepartmentHeadRole } from "../../utils/roles.js"
import { approvalCoverService } from "../approvalCover/approvalCover.service.js"
import { isCoordinatorRun } from "./checklistCoordinatorRun.js"

export type ChecklistApprovalStage = "HOD" | "PC"

/** asFinal decides at any stage: an admin, a PC, or someone picked to approve this run. */
export type StageAuthority = { asHead: boolean; asFinal: boolean }

/** Approving and sending back follow one rule, and either one ends the wait. A run waits for its head first; an admin or a PC may step in at any time. */
export const canDecideAt = (stage: ChecklistApprovalStage, authority: StageAuthority): boolean =>
    authority.asFinal || (stage === "HOD" && authority.asHead)

export const stageOf = (instance: { approvalStage: ChecklistApprovalStage | null }): ChecklistApprovalStage =>
    instance.approvalStage ?? "PC"

type Approver = { id: string; role: string; departmentId?: string | null }

const authorityOf = (person: Approver, assigneeDepartmentIds: Set<string>, reviewerIds: string[]): StageAuthority => ({
    asFinal: isAdminOrPc(person.role) || reviewerIds.includes(person.id),
    // A department head acts on any run in their own department, picked as a reviewer or not.
    asHead: isDepartmentHeadRole(person.role) && !!person.departmentId && assigneeDepartmentIds.has(person.departmentId),
})

export const stageAuthority = async (user: AccessTokenPayload, assigneeDepartmentIds: Set<string>, reviewerIds: string[]): Promise<StageAuthority> => {
    const own = authorityOf({ id: user.sub, role: user.role, departmentId: user.departmentId }, assigneeDepartmentIds, reviewerIds)
    if (own.asFinal) return own
    const covers = await approvalCoverService.activeCoversFor(user.sub)
    return covers.reduce<StageAuthority>((acc, cover) => {
        const borrowed = authorityOf(cover, assigneeDepartmentIds, reviewerIds)
        return { asFinal: acc.asFinal || borrowed.asFinal, asHead: acc.asHead || borrowed.asHead }
    }, own)
}

// The head stage applies whenever an active head of the people's department exists, whether or not they were
// also picked as a reviewer on the run: a department head approves their team's work by department, not by pick.
// The exception is an audit with approvers of its own, such as HR: it goes straight to them, and to a PC or an admin.
export const firstApprovalStage = async (instanceId: string, assigneeIds: string[], assigneeDepartmentIds: Set<string>): Promise<ChecklistApprovalStage> => {
    if (await isCoordinatorRun(instanceId)) return "PC"
    if ((await auditApproverIds(instanceId, assigneeIds)).length) return "PC"
    if (!assigneeDepartmentIds.size) return "PC"
    const heads = await db.select({ id: users.id }).from(users).where(and(
        inArray(users.role, ["MANAGER", "SENIOR"]),
        inArray(users.departmentId, [...assigneeDepartmentIds]),
        eq(users.isActive, true),
        assigneeIds.length ? notInArray(users.id, assigneeIds) : undefined,
    )).limit(1)
    return heads.length ? "HOD" : "PC"
}

/** The people picked to approve an audit, except one who fills it. Empty for an ordinary checklist, whose department head always comes first. */
export const auditApproverIds = async (instanceId: string, fillerIds: string[]): Promise<string[]> => {
    const rows = await db.select({ userId: checklistInstanceReviewers.userId })
        .from(checklistInstanceReviewers)
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceReviewers.instanceId))
        .innerJoin(users, eq(users.id, checklistInstanceReviewers.userId))
        .where(and(eq(checklistInstanceReviewers.instanceId, instanceId), eq(checklistInstances.scoringMode, "POINTS"), eq(users.isActive, true)))
    return rows.map((r) => r.userId).filter((id) => !fillerIds.includes(id))
}

export const stageHeadIds = async (assigneeIds: string[], assigneeDepartmentIds: Set<string>): Promise<string[]> => {
    if (!assigneeDepartmentIds.size) return []
    const heads = await db.select({ id: users.id }).from(users).where(and(
        inArray(users.role, ["MANAGER", "SENIOR"]),
        inArray(users.departmentId, [...assigneeDepartmentIds]),
        eq(users.isActive, true),
        assigneeIds.length ? notInArray(users.id, assigneeIds) : undefined,
    ))
    return heads.map((h) => h.id)
}

/** Who a waiting run is with now. When every head it waited for has left, it is the PC's, so it is never stuck. */
export const currentStage = async (instance: { approvalStage: ChecklistApprovalStage | null }, fillerIds: string[], assigneeDepartmentIds: Set<string>): Promise<ChecklistApprovalStage> => {
    if (stageOf(instance) === "PC") return "PC"
    return (await stageHeadIds(fillerIds, assigneeDepartmentIds)).length ? "HOD" : "PC"
}
