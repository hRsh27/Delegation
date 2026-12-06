import { inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { users } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import { isOwnScopeRole } from "../../utils/roles.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"

export const OUTSIDE_TEAM_MESSAGE =
    "You can name only people from your own department. For another department, pick the department and its manager chooses the person."

type Giver = Pick<AccessTokenPayload, "sub" | "role" | "departmentId">

export const isInsideTeam = (giver: Giver, departmentIds: (string | null | undefined)[]): boolean =>
    !!giver.departmentId && departmentIds.every((id) => id === giver.departmentId)

export const peerReviewersFor = (giver: Giver, namedIds: string[]): string[] =>
    namedIds.some((id) => id !== giver.sub) ? [giver.sub] : []

const departmentsOf = async (userIds: string[]) =>
    (await db.select({ departmentId: users.departmentId }).from(users).where(inArray(users.id, userIds)))
        .map((r) => r.departmentId)

export const resolvePeerReviewers = async (
    giver: Giver,
    people: (string | null | undefined)[],
    departmentId: string | null | undefined,
): Promise<string[]> => {
    const namedIds = [...new Set(people.filter((id): id is string => !!id))]
    if (!isOwnScopeRole(giver.role) || namedIds.length === 0) return []
    const departments = await departmentsOf(namedIds)
    const known = departments.length === namedIds.length
    if (!known || !isInsideTeam(giver, [...departments, departmentId ?? giver.departmentId])) {
        throw AppError.forbidden(OUTSIDE_TEAM_MESSAGE)
    }
    return peerReviewersFor(giver, namedIds)
}
