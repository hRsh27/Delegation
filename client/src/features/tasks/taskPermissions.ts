import type { Task } from '../../api/task';
import { isAdminOrPc } from '../../lib/adminOrPc';
import { leadsDepartment, type DepartmentLead } from '../../lib/departmentHead';
import { taskAssigneeIds } from './cardFields';

type Viewer = (DepartmentLead & { id: string }) | null | undefined;

/** Admin and PC may do anything to any delegation. */
export const runsDelegations = (user: Viewer): boolean => isAdminOrPc(user?.role);

const canMutateTask = (task: Task, user: Viewer): boolean => {
  if (!user) return false;
  if (runsDelegations(user)) return true;
  if (user.role === 'APPROVAL_MANAGER') return false;
  return task.userId === user.id || taskAssigneeIds(task).includes(user.id);
};

const statusFrozen = (task: Task, user: Viewer): boolean =>
  !!task.declinedAt || (!!task.awaitingHeadApproval && !runsDelegations(user));

export const canMoveTask = (task: Task, user: Viewer): boolean =>
  canMutateTask(task, user) && (task.status !== 'done' || runsDelegations(user)) && !statusFrozen(task, user);

export const viewOnlyReason = (task: Task, user: Viewer): string | null => {
  if (!user || canEditTaskContent(task, user)) return null;
  if (user.role === 'APPROVAL_MANAGER') return 'Approval managers review delegations from the approval queue.';
  if (task.declinedAt) return 'This delegation was declined. The department head can reopen it.';
  if (task.status === 'done' && !runsDelegations(user)) return 'This delegation is closed. Only an admin or PC can change it.';
  if (leadsDepartment(user, task.departmentId) && !canMutateTask(task, user)) return 'You can choose who does this delegation. Only the person who raised it can change the other details.';
  if (!canMutateTask(task, user)) return "You can see this delegation, but you are not on it, so you can't change it.";
  return 'Only the person who raised this can change the details. You can move the status and add files.';
};

export const canAssignTask = (task: Task, user: Viewer): boolean => {
  if (!user || task.declinedAt) return false;
  if (task.status === 'draft') return canEditTaskContent(task, user);
  if (task.status === 'done' && !runsDelegations(user)) return false;
  return canEditTaskContent(task, user) || leadsDepartment(user, task.departmentId);
};

export const canEditTaskContent = (task: Task, user: Viewer): boolean => {
  if (!user || !canMutateTask(task, user) || (task.status === 'done' && !runsDelegations(user))) return false;
  if (user.role !== 'USER' && user.role !== 'AGENT') return true;
  const isCreator = task.userId === user.id;
  const isAssignee = taskAssigneeIds(task).includes(user.id);
  return isCreator && (task.status === 'draft' || !isAssignee);
};

/** The person who gave the work out, and is not doing it, may send it back before or after it is approved. */
export const canReopenAsRaiser = (task: Task, user: Viewer): boolean =>
  !!user && task.userId === user.id && !taskAssigneeIds(task).includes(user.id) && !task.declinedAt
  && (task.status === 'pending_approval' || task.status === 'done');
