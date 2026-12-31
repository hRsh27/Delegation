import { db } from "../../config/db.js"
import { tasks, taskAdditionalAssignees, taskReviewers } from "../../db/schema/index.js"
import { eq, and, ne, or, inArray, isNull, sql } from "drizzle-orm"
import { AppError } from "../../utils/AppError.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import type { UpdateTaskInput } from "./task.validation.js"
import { canApproveAtStage, type ApprovalStage } from "../tickets/ticketApproval.js"
import { approvalRowsOf, canApproveCompletion, completionPendingDepartments } from "./taskDepartmentApprovals.js"
import { approvalCoverService } from "../approvalCover/approvalCover.service.js"
import { borrowAuthority } from "../approvalCover/coverAuthority.js"
import { isAdminOrPc, isOwnScopeRole, ledDepartmentIds } from "../../utils/roles.js"

export const selfAndDepartmentCondition = (user: AccessTokenPayload) =>
    or(eq(tasks.userId, user.sub), eq(tasks.assigneeId, user.sub));

export const NOT_DELETED = isNull(tasks.deletedAt);

export const additionalAssigneeTaskIds = async (userId: string): Promise<string[]> => {
    const rows = await db.select({ taskId: taskAdditionalAssignees.taskId })
        .from(taskAdditionalAssignees)
        .where(eq(taskAdditionalAssignees.userId, userId));
    return rows.map((r) => r.taskId);
};

export const reviewerTaskIds = async (userId: string): Promise<string[]> => {
    const rows = await db.select({ taskId: taskReviewers.taskId })
        .from(taskReviewers)
        .where(eq(taskReviewers.userId, userId));
    return rows.map((r) => r.taskId);
};

const departmentApprovalInvolves = (departmentIds: string[]) =>
    sql`${tasks.id} IN (SELECT taskId FROM TaskDepartmentApproval WHERE departmentId IN ${departmentIds})`;

export const buildVisibilityCondition = async (user: AccessTokenPayload) => {
    const own = await buildOwnVisibilityCondition(user);
    if (own === undefined) return undefined;
    const covers = await approvalCoverService.activeCoversFor(user.sub);
    if (covers.length === 0) return own;
    const parts = [own];
    for (const cover of covers) {
        const borrowed = await buildOwnVisibilityCondition(borrowAuthority(user, cover));
        if (borrowed === undefined) return undefined;
        parts.push(borrowed);
    }
    return or(...parts);
};

const buildOwnVisibilityCondition = async (user: AccessTokenPayload) => {
    if (isAdminOrPc(user.role) || user.role === "APPROVAL_MANAGER") return undefined;

    const additionalIds = await additionalAssigneeTaskIds(user.sub);
    const selfCondition = additionalIds.length
        ? or(selfAndDepartmentCondition(user), inArray(tasks.id, additionalIds))
        : selfAndDepartmentCondition(user);

    const reviewedIds = await reviewerTaskIds(user.sub);
    const withReviewer = reviewedIds.length
        ? or(selfCondition, inArray(tasks.id, reviewedIds))
        : selfCondition;

    const led = ledDepartmentIds(user);
    if (led.length) return or(inArray(tasks.departmentId, led), departmentApprovalInvolves(led), withReviewer);

    return withReviewer;
};

/** The PC gives the final word on every delegation, their own work included. Someone covering for the PC does not get that on work of their own. */
export const approvesOwnDelegation = (user: AccessTokenPayload): boolean => user.role === "ADMIN" || (user.role === "PC" && !user.isCover);

export const assertCanVerify = async (
    task: { id: string; departmentId: string | null; assigneeId: string | null; userId: string; approvalStage: ApprovalStage | null },
    user: AccessTokenPayload,
) => {
    if (!approvesOwnDelegation(user)) {
        const additional = (await db.select({ userId: taskAdditionalAssignees.userId })
            .from(taskAdditionalAssignees)
            .where(eq(taskAdditionalAssignees.taskId, task.id))).map((r) => r.userId);
        if (task.assigneeId === user.sub || additional.includes(user.sub)) {
            throw AppError.forbidden("You can't approve a delegation assigned to you. Someone else has to review it.");
        }
    }
    const stage: ApprovalStage = task.approvalStage ?? "PC";
    if (stage === "HOD" && user.role !== "ADMIN") {
        const rows = await approvalRowsOf(task.id);
        if (completionPendingDepartments(rows).length > 0) {
            if (canApproveCompletion(rows, user)) return;
            throw AppError.forbidden("This delegation is waiting for the heads of the departments involved. Your department has already approved it, or it is not yours to approve.");
        }
    }
    if (stage === "PC" && approvesOwnDelegation(user)) return;
    const [reviewer] = stage === "PC"
        ? await db.select({ id: taskReviewers.id })
            .from(taskReviewers)
            .where(and(eq(taskReviewers.taskId, task.id), eq(taskReviewers.userId, user.sub)))
            .limit(1)
        : [];
    if (canApproveAtStage(stage, task, user, !!reviewer)) return;
    throw AppError.forbidden(stage === "HOD" ? "This delegation is waiting for the department head to approve first." : "This delegation is waiting for the PC to give the final approval.");
};

export const buildMutationCondition = async (user: AccessTokenPayload) => {
    if (isAdminOrPc(user.role)) return undefined;

    const additionalIds = await additionalAssigneeTaskIds(user.sub);
    return additionalIds.length
        ? or(selfAndDepartmentCondition(user), inArray(tasks.id, additionalIds))
        : selfAndDepartmentCondition(user);
};

const PEOPLE_FIELDS = ["assigneeId", "additionalAssigneeIds", "departmentId", "reviewerIds"] as const;

/** Those who approve delegations leave them alone, except that a PC does the work given to them. Who does it stays with whoever gave it, so a PC never hands work on and then approves it. */
export const assertReviewerMayUpdate = async (taskId: string, input: UpdateTaskInput, user: AccessTokenPayload) => {
    if (user.role === "APPROVAL_MANAGER") throw AppError.forbidden("An approval manager can only act on a delegation through the verification queue.");
    if (user.role !== "PC") return;
    const [mine] = await db.select({ id: tasks.id }).from(tasks)
        .where(and(eq(tasks.id, taskId), ne(tasks.status, "draft"), or(eq(tasks.assigneeId, user.sub), inArray(tasks.id, await additionalAssigneeTaskIds(user.sub)))))
        .limit(1);
    if (!mine) throw AppError.forbidden("A PC can only change a delegation that is given to them. The rest are approved from the verification queue.");
    if (PEOPLE_FIELDS.some((field) => input[field] !== undefined)) {
        throw AppError.forbidden("Only the person who gave you this delegation, or an admin, can change who does it.");
    }
};

export const assertCanSetReviewers = (reviewerIds: string[] | undefined, user: AccessTokenPayload) => {
    if (reviewerIds === undefined) return;
    if (!isAdminOrPc(user.role)) {
        throw AppError.forbidden("Only an admin or PC can choose who reviews a delegation.");
    }
};

export const FRONT_LINE_CONTENT_FIELDS = [
    "title", "description", "priority", "startDate", "dueDate", "reminderMinutesBefore", "reminderChannel",
    "projectId", "additionalAssigneeIds", "tagIds",
] as const;
export const assertFrontLineCanEdit = (
    existing: { userId: string; assigneeId: string | null; status: string },
    isAdditionalAssignee: boolean,
    input: UpdateTaskInput,
    user: AccessTokenPayload,
) => {
    if (!isOwnScopeRole(user.role)) return;
    const touchesContent = FRONT_LINE_CONTENT_FIELDS.some((field) => input[field] !== undefined);
    if (!touchesContent) return;
    const isCreator = existing.userId === user.sub;
    const isAssignee = existing.assigneeId === user.sub || isAdditionalAssignee;
    if (isCreator && (existing.status === "draft" || !isAssignee)) return;
    throw AppError.forbidden("You can update the status of this delegation, not its details. Ask the person who gave it to you.");
};

export const NOT_GATED = and(eq(tasks.awaitingHeadApproval, false), isNull(tasks.declinedAt));
