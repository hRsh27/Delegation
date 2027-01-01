import { isAdminOrPc } from './adminOrPc';
import { leadsDepartment, type DepartmentLead } from './departmentHead';

export type ApprovalStage = 'HOD' | 'PC';

interface Approver extends DepartmentLead {
  id: string;
  /** Standing in for someone who is away. */
  isCover?: boolean;
}

interface ApprovalTicket {
  departmentId: string | null;
  userId: string;
  assigneeId: string | null;
  assigneeIds?: string[];
  approvalStage?: ApprovalStage | null;
  reviewers?: { id: string }[];
  completionPendingDepartmentIds?: string[];
}

export const stageOf = (ticket: Pick<ApprovalTicket, 'approvalStage'>): ApprovalStage => ticket.approvalStage ?? 'PC';

export const isDepartmentHead = (user: Approver, ticket: Pick<ApprovalTicket, 'departmentId'>): boolean =>
  leadsDepartment(user, ticket.departmentId);

type Approvers = Approver | readonly Approver[] | null | undefined;

const approversOf = (users: Approvers): readonly Approver[] => (!users ? [] : 'role' in users ? [users] : users);

export const isDepartmentHeadOf = (users: Approvers, ticket: Pick<ApprovalTicket, 'departmentId'>): boolean =>
  approversOf(users).some((user) => isDepartmentHead(user, ticket));

export const canApproveTicket = (users: Approvers, ticket: ApprovalTicket): boolean =>
  approversOf(users).some((user) => canApproveAs(user, ticket));

const isNamedReviewer = (user: Approver, ticket: ApprovalTicket): boolean => !!ticket.reviewers?.some((r) => r.id === user.id);

const canApproveAs = (user: Approver | null | undefined, ticket: ApprovalTicket): boolean => {
  if (!user) return false;
  const runsEverything = isAdminOrPc(user.role);
  if (runsEverything && !user.isCover) return true;
  if (ticket.assigneeId === user.id || ticket.assigneeIds?.includes(user.id)) return false;
  if (runsEverything || isNamedReviewer(user, ticket)) return true;
  if (stageOf(ticket) !== 'HOD') return false;
  return ticket.completionPendingDepartmentIds?.length
    ? ticket.completionPendingDepartmentIds.some((id) => leadsDepartment(user, id))
    : isDepartmentHead(user, ticket);
};

/** With several departments on a delegation each head answers only for their own, so it stays open until the last one approves. */
export const isFinalApproval = (users: Approvers, ticket: ApprovalTicket): boolean =>
  approversOf(users).some((user) => isAdminOrPc(user.role) || isNamedReviewer(user, ticket))
  || (ticket.completionPendingDepartmentIds ?? []).every((id) => approversOf(users).some((user) => leadsDepartment(user, id)));

export const taskApprovalSubject = (task: {
  departmentId?: string | null;
  userId: string;
  assigneeId: string | null;
  additionalAssigneeIds?: string[];
  approvalStage?: ApprovalStage | null;
  reviewers?: { id: string }[];
  departmentApprovals?: { departmentId: string; completion: 'none' | 'pending' | 'approved' }[];
}): ApprovalTicket => ({
  departmentId: task.departmentId ?? null,
  userId: task.userId,
  assigneeId: task.assigneeId,
  assigneeIds: [...(task.assigneeId ? [task.assigneeId] : []), ...(task.additionalAssigneeIds ?? [])],
  approvalStage: task.approvalStage ?? null,
  reviewers: task.reviewers,
  completionPendingDepartmentIds: (task.departmentApprovals ?? []).filter((a) => a.completion === 'pending').map((a) => a.departmentId),
});
