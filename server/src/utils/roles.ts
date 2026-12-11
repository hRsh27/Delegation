import type { Role } from "../db/schema/core.js"

type MaybeRole = Role | string | null | undefined

export const isAdminOrPc = (role: MaybeRole): boolean => role === "ADMIN" || role === "PC"

export const isDepartmentHeadRole = (role: MaybeRole): boolean => role === "MANAGER" || role === "SENIOR"

// Roles whose "team" checklist view is the runs they are picked on as a reviewer.
export const followsReviewedRuns = (role: MaybeRole): boolean => isDepartmentHeadRole(role) || role === "APPROVAL_MANAGER"

export const isOwnScopeRole = (role: MaybeRole): boolean => role === "AGENT" || role === "USER"
