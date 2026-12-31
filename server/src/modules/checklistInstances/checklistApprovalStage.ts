import { and, eq, inArray, notInArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { users } from "../../db/schema/index.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { isDepartmentHeadRole } from "../../utils/roles.js"
import { approvalCoverService } from "../approvalCover/approvalCover.service.js"
import { isCoordinatorRun } from "./checklistCoordinatorRun.js"

export type ChecklistApprovalStage = "HOD" | "PC"

/** asFinal decides at any stage: an admin, or someone picked to approve this run. */
export type StageAuthority = { asHead: boolean; asPc: boolean; asFinal: boolean }

/** Approving and sending back follow one rule, and either one ends the wait. A run is the head's or the PC's, never both. */
export const canDecideAt = (stage: ChecklistApprovalStage, authority: StageAuthority): boolean =>
    authority.asFinal || (stage === "HOD" ? authority.asHead : authority.asPc)

export const stageOf = (instance: { approvalStage: ChecklistApprovalStage | null }): ChecklistApprovalStage =>
    instance.approvalStage ?? "PC"

type Approver = { id: string; role: string; departmentId?: string | null }

const authorityOf = (person: Approver, assigneeDepartmentIds: Set<string>, reviewerIds: string[]): StageAuthority => ({
    // The builder picks every PC as a reviewer by default, so being picked gives a PC nothing extra.
    asFinal: person.role === "ADMIN" || (person.role !== "PC" && reviewerIds.includes(person.id)),
    asPc: person.role === "PC",
    // A department head acts on any run in their own department, picked as a reviewer or not.
    asHead: isDepartmentHeadRole(person.role) && !!person.departmentId && assigneeDepartmentIds.has(person.departmentId),
})

export const stageAuthority = async (user: AccessTokenPayload, assigneeDepartmentIds: Set<string>, reviewerIds: string[]): Promise<StageAuthority> => {
    const own = authorityOf({ id: user.sub, role: user.role, departmentId: user.departmentId }, assigneeDepartmentIds, reviewerIds)
    if (own.asFinal) return own
    const covers = await approvalCoverService.activeCoversFor(user.sub)
    return covers.reduce<StageAuthority>((acc, cover) => {
        const borrowed = authorityOf(cover, assigneeDepartmentIds, reviewerIds)
        return { asFinal: acc.asFinal || borrowed.asFinal, asHead: acc.asHead || borrowed.asHead, asPc: acc.asPc || borrowed.asPc }
    }, own)
}

// The head stage applies whenever an active head of the people's department exists, whether or not they were
// also picked as a reviewer on the run: a department head approves their team's work by department, not by pick.
export const firstApprovalStage = async (instanceId: string, assigneeIds: string[], assigneeDepartmentIds: Set<string>): Promise<ChecklistApprovalStage> => {
    if (await isCoordinatorRun(instanceId)) return "PC"
    if (!assigneeDepartmentIds.size) return "PC"
    const heads = await db.select({ id: users.id }).from(users).where(and(
        inArray(users.role, ["MANAGER", "SENIOR"]),
        inArray(users.departmentId, [...assigneeDepartmentIds]),
        eq(users.isActive, true),
        assigneeIds.length ? notInArray(users.id, assigneeIds) : undefined,
    )).limit(1)
    return heads.length ? "HOD" : "PC"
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

/** Who a waiting run is with now. When every head it waited for has left, it is the PC's, so it is never stuck. waitsForHeadSql is the same rule for a query. */
export const currentStage = async (instance: { approvalStage: ChecklistApprovalStage | null }, fillerIds: string[], assigneeDepartmentIds: Set<string>): Promise<ChecklistApprovalStage> => {
    if (stageOf(instance) === "PC") return "PC"
    return (await stageHeadIds(fillerIds, assigneeDepartmentIds)).length ? "HOD" : "PC"
}
