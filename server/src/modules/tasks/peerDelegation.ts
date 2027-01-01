import { eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { users } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import { isOwnScopeRole } from "../../utils/roles.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"

export const OUTSIDE_TEAM_MESSAGE =
    "You can name only people from your own department. For another department, pick the department and its manager chooses the person."

type Giver = Pick<AccessTokenPayload, "sub" | "role"> & { departmentId?: string | null }
type Work = { people: (string | null | undefined)[]; departmentId: string | null | undefined }

export const isInsideTeam = (giver: Giver, departmentIds: (string | null | undefined)[]): boolean =>
    !!giver.departmentId && departmentIds.every((id) => id === giver.departmentId)

/** Teammates hand work to each other without anyone's approval. A head's work is checked by the head, and nobody skips approval on work they gave themselves. */
export const isBetweenTeammates = (giver: Giver, namedIds: string[], departmentIds: (string | null | undefined)[]): boolean =>
    isOwnScopeRole(giver.role) && namedIds.some((id) => id !== giver.sub) && isInsideTeam(giver, departmentIds)

const departmentsInvolved = async (giver: Giver, { people, departmentId }: Work) => {
    const namedIds = [...new Set(people.filter((id): id is string => !!id))]
    const rows = namedIds.length ? await db.select({ departmentId: users.departmentId }).from(users).where(inArray(users.id, namedIds)) : []
    const unknown = rows.length < namedIds.length ? [null] : []
    return { namedIds, departmentIds: [...rows.map((r) => r.departmentId), ...unknown, departmentId ?? giver.departmentId] }
}

/** Whether new work stays between teammates. Staff who name someone outside their own department are refused. */
export const checkTeamWork = async (giver: Giver, work: Work): Promise<boolean> => {
    if (!isOwnScopeRole(giver.role)) return false
    const { namedIds, departmentIds } = await departmentsInvolved(giver, work)
    if (namedIds.length > 0 && !isInsideTeam(giver, departmentIds)) throw AppError.forbidden(OUTSIDE_TEAM_MESSAGE)
    return isBetweenTeammates(giver, namedIds, departmentIds)
}

/** The same for work that already exists, once the people or the department on it change. */
export const staysWithinTeam = async (giverId: string, work: Work): Promise<boolean> => {
    const [giver] = await db.select({ sub: users.id, role: users.role, departmentId: users.departmentId }).from(users).where(eq(users.id, giverId)).limit(1)
    if (!giver || !isOwnScopeRole(giver.role)) return false
    const { namedIds, departmentIds } = await departmentsInvolved(giver, work)
    return isBetweenTeammates(giver, namedIds, departmentIds)
}
