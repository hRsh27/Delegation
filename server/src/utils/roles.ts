import type { Role } from "../db/schema/core.js"

type MaybeRole = Role | string | null | undefined

export const isAdminOrPc = (role: MaybeRole): boolean => role === "ADMIN" || role === "PC"

/** Whose app a person may open as a read-only preview: an Admin anyone but another Admin, a PC anyone but an Admin or the Owner. */
export const canPreviewRole = (viewer: MaybeRole, target: MaybeRole): boolean =>
    isAdminOrPc(viewer) && target !== "ADMIN" && (viewer === "ADMIN" || target !== "OWNER")

export const DEPARTMENT_HEAD_ROLES: Role[] = ["MANAGER", "SENIOR"]

export const isDepartmentHeadRole = (role: MaybeRole): boolean => DEPARTMENT_HEAD_ROLES.some((head) => head === role)

/** `reportingDepartmentIds` are the departments that report to theirs, loaded with the account. */
export type DepartmentLead = { role: string; departmentId?: string | null; reportingDepartmentIds?: string[] }

/** The departments a head decides for: their own and those that report to it. Nobody else has any. */
export const ledDepartmentIds = ({ role, departmentId, reportingDepartmentIds = [] }: DepartmentLead): string[] =>
    isDepartmentHeadRole(role) && departmentId ? [departmentId, ...reportingDepartmentIds] : []

export const leadsDepartment = (person: DepartmentLead, departmentId: string | null | undefined): boolean =>
    !!departmentId && ledDepartmentIds(person).includes(departmentId)

// Roles whose "team" checklist view is the runs they are picked on as a reviewer.
export const followsReviewedRuns = (role: MaybeRole): boolean => isDepartmentHeadRole(role) || role === "APPROVAL_MANAGER"

export const isOwnScopeRole = (role: MaybeRole): boolean => role === "AGENT" || role === "USER"
