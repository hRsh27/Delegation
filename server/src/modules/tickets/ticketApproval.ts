import { eq } from "drizzle-orm"
import { db } from "../../config/db.js"
import { users } from "../../db/schema/index.js"
import { isAdminOrPc, leadsDepartment, type DepartmentLead } from "../../utils/roles.js"
import { AppError } from "../../utils/AppError.js"
import { departmentHeadIds } from "../departments/departmentTeams.js"

export type ApprovalStage = "HOD" | "PC"

type Actor = DepartmentLead & { sub: string }

type StageTicket = {
  departmentId: string | null
  assigneeId: string | null
}

export const isDepartmentHead = (user: Actor, ticket: Pick<StageTicket, "departmentId">): boolean =>
  leadsDepartment(user, ticket.departmentId)

/** Admin and PC have the final word on everything, their own work included. Someone standing in for them does not get that on work of their own. */
export const approvesOwnWork = (user: { role: Actor["role"]; isCover?: boolean }): boolean => isAdminOrPc(user.role) && !user.isCover

export const canApproveAtStage = (stage: ApprovalStage, ticket: StageTicket, user: Actor & { isCover?: boolean }, isNamedReviewer: boolean): boolean => {
  if (approvesOwnWork(user)) return true
  if (ticket.assigneeId === user.sub) return false
  if (isAdminOrPc(user.role) || isNamedReviewer) return true
  return stage === "HOD" && isDepartmentHead(user, ticket)
}

/** Finished work is approved by the head of the department that did it. With no head free to decide, the PC does. */
export const finishedTicketStage = async (ticket: Pick<StageTicket, "departmentId" | "assigneeId">): Promise<ApprovalStage> => {
  if (!ticket.departmentId) return "PC"
  const heads = await departmentHeadIds([ticket.departmentId], [ticket.assigneeId])
  return heads.length ? "HOD" : "PC"
}

export const resolveGateDepartment = async (
  departmentId: string | null,
  assigneeId: string | null,
  strict = true,
): Promise<string | null> => {
  if (!assigneeId) return departmentId
  const [person] = await db.select({ departmentId: users.departmentId }).from(users).where(eq(users.id, assigneeId)).limit(1)
  const personDepartmentId = person?.departmentId ?? null
  if (!departmentId) return personDepartmentId
  if (strict && personDepartmentId && personDepartmentId !== departmentId) {
    throw AppError.badRequest("That person is not in the selected department. Pick the department they belong to so its head can approve.")
  }
  return departmentId
}

export const ticketNeedsHeadApproval = async (ticket: Pick<StageTicket, "departmentId">, actor: Actor): Promise<boolean> => {
  if (!ticket.departmentId) return false
  if (isDepartmentHead(actor, ticket)) return false
  const heads = await departmentHeadIds([ticket.departmentId], [actor.sub])
  return heads.length > 0
}

export const canApproveAssignment = (ticket: Pick<StageTicket, "departmentId">, user: Actor): boolean => {
  if (isAdminOrPc(user.role)) return true
  return isDepartmentHead(user, ticket)
}
