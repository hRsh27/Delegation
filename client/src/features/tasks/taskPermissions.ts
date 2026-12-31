import type { Task } from '../../api/task';
import { leadsDepartment, type DepartmentLead } from '../../lib/departmentHead';
import { taskAssigneeIds } from './cardFields';

type Viewer = (DepartmentLead & { id: string }) | null | undefined;

const canMutateTask = (task: Task, user: Viewer): boolean => {
  if (!user) return false;
  if (user.role === 'ADMIN') return true;
  if (user.role === 'APPROVAL_MANAGER') return false;
  const isGivenToMe = taskAssigneeIds(task).includes(user.id);
  // A PC approves other people's work, so they change only what is given to them.
  if (user.role === 'PC') return isGivenToMe && task.status !== 'draft';
  return task.userId === user.id || isGivenToMe;
};

const statusFrozen = (task: Task, user: Viewer): boolean =>
  !!task.declinedAt || (!!task.awaitingHeadApproval && user?.role !== 'ADMIN');

export const canMoveTask = (task: Task, user: Viewer): boolean =>
  canMutateTask(task, user) && (task.status !== 'done' || user?.role === 'ADMIN') && !statusFrozen(task, user);

export const viewOnlyReason = (task: Task, user: Viewer): string | null => {
  if (!user || canEditTaskContent(task, user)) return null;
  if (user.role === 'PC' && !canMutateTask(task, user)) return 'You approve this delegation. You can change only the ones given to you.';
  if (user.role === 'APPROVAL_MANAGER') return 'Approval managers review delegations from the approval queue.';
  if (task.declinedAt) return 'This delegation was declined. The department head can reopen it.';
  if (task.status === 'done' && user.role !== 'ADMIN') return 'This delegation is approved and closed. Only an admin can change it.';
  if (leadsDepartment(user, task.departmentId) && !canMutateTask(task, user)) return 'You can choose who does this delegation. Only the person who raised it can change the other details.';
  if (!canMutateTask(task, user)) return "You can see this delegation, but you are not on it, so you can't change it.";
  return 'Only the person who raised this can change the details. You can move the status and add files.';
};

export const canAssignTask = (task: Task, user: Viewer): boolean => {
  if (!user || user.role === 'PC' || task.declinedAt) return false;
  if (task.status === 'draft') return canEditTaskContent(task, user);
  if (task.status === 'done' && user.role !== 'ADMIN') return false;
  return canEditTaskContent(task, user) || leadsDepartment(user, task.departmentId);
};

export const canEditTaskContent = (task: Task, user: Viewer): boolean => {
  if (!user || !canMutateTask(task, user) || (task.status === 'done' && user.role !== 'ADMIN')) return false;
  if (user.role !== 'USER' && user.role !== 'AGENT') return true;
  const isCreator = task.userId === user.id;
  const isAssignee = taskAssigneeIds(task).includes(user.id);
  return isCreator && (task.status === 'draft' || !isAssignee);
};

/** The person who gave the work out, and is not doing it, may send it back before or after it is approved. */
export const canReopenAsRaiser = (task: Task, user: Viewer): boolean =>
  !!user && task.userId === user.id && !taskAssigneeIds(task).includes(user.id) && !task.declinedAt
  && (task.status === 'pending_approval' || task.status === 'done');
