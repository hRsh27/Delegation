import { AppError } from "./AppError.js"
import { isAdminOrPc, isDepartmentHeadRole } from "./roles.js"
import type { AccessTokenPayload } from "../middleware/auth/auth.js"

/** Roles that may open the BI figures: the org-wide desk and department heads. */
export const BI_ROLES = ["ADMIN", "PC", "MANAGER", "SENIOR"] as const

interface BiFilter { storeId?: string; departmentId?: string }

/** The store and department a BI figure may cover: the org desk keeps what it asked for, a head is pinned to their own department. */
export const biScopeFor = (user: Pick<AccessTokenPayload, "role" | "departmentId">, asked: BiFilter): BiFilter => {
    if (isAdminOrPc(user.role)) return asked
    if (isDepartmentHeadRole(user.role) && user.departmentId) return { departmentId: user.departmentId }
    throw AppError.forbidden()
}
