import type { Role } from "../../db/schema/core.js"

type VerifierProfile = { departmentId?: string | null }

export const CAN_VERIFY_BY_ROLE: Partial<Record<Role, (assigneeDepartmentIds: Set<string>, user: VerifierProfile) => boolean>> = {
    ADMIN: () => true,
    PC: () => true,
    // MANAGER and SENIOR verify only runs they are picked on as a reviewer (checked before these rules), not every run
    // of their department: a department head should not see or approve a checklist they were not picked for.
}

export type CoverFrom = { id: string; role: Role; departmentId: string | null }

export const coverCanVerify = (from: CoverFrom, assigneeDepartmentIds: Set<string>, reviewerIds: string[]): boolean =>
    reviewerIds.includes(from.id) || (CAN_VERIFY_BY_ROLE[from.role]?.(assigneeDepartmentIds, from) ?? false)
