import type { Role } from "../../db/schema/core.js"

type VerifierProfile = { departmentId?: string | null }

const isHeadOfAssignees = (assigneeDepartmentIds: Set<string>, user: VerifierProfile): boolean =>
    !!user.departmentId && assigneeDepartmentIds.has(user.departmentId)

export const CAN_VERIFY_BY_ROLE: Partial<Record<Role, (assigneeDepartmentIds: Set<string>, user: VerifierProfile) => boolean>> = {
    ADMIN: () => true,
    PC: () => true,
    // A department head can act on any run in their own department, not only one they were explicitly picked to
    // review on. checklistApprovalStage then limits what they can actually do with it: move it on to PC while it's
    // still at the HOD stage, nothing once it has moved past them.
    MANAGER: isHeadOfAssignees,
    SENIOR: isHeadOfAssignees,
}

export type CoverFrom = { id: string; role: Role; departmentId: string | null }

export const coverCanVerify = (from: CoverFrom, assigneeDepartmentIds: Set<string>, reviewerIds: string[]): boolean =>
    reviewerIds.includes(from.id) || (CAN_VERIFY_BY_ROLE[from.role]?.(assigneeDepartmentIds, from) ?? false)
