import type { Task } from '../../api/task';
import type { DepartmentLead } from '../../lib/departmentHead';
import { canApproveTicket, taskApprovalSubject } from '../../lib/ticketApproval';
import { taskAssigneeIds } from './cardFields';
import { taskFlowState } from './taskFlow';
import { canMoveTask } from './taskPermissions';

type Person = DepartmentLead & { id: string };

export type TurnAction = 'start' | 'resume' | 'finish' | 'review';

export const TURN_LABEL: Record<TurnAction, string> = {
  start: 'Start',
  resume: 'Resume',
  finish: 'Finish',
  review: 'Review',
};

const WORK_ACTION: Partial<Record<Task['status'], TurnAction>> = {
  todo: 'start',
  in_progress: 'finish',
  on_hold: 'resume',
};

/** What this person has to do next on a delegation, or null while it waits for somebody else. */
export const turnOf = (task: Task, user: Person | null | undefined, approvers: readonly Person[]): TurnAction | null => {
  if (!user || task.declinedAt) return null;
  if (task.awaitingHeadApproval) return taskFlowState(task, user).needsMyDecision ? 'review' : null;
  if (task.status === 'pending_approval') return canApproveTicket(approvers, taskApprovalSubject(task)) ? 'review' : null;
  if (!taskAssigneeIds(task).includes(user.id) || !canMoveTask(task, user)) return null;
  return WORK_ACTION[task.status] ?? null;
};

export interface TurnGroups {
  mine: { task: Task; action: TurnAction }[];
  others: Task[];
  done: Task[];
}

/** Keeps the order the list came in. */
export const groupByTurn = (tasks: readonly Task[], user: Person | null | undefined, approvers: readonly Person[]): TurnGroups => {
  const groups: TurnGroups = { mine: [], others: [], done: [] };
  for (const task of tasks) {
    const action = turnOf(task, user, approvers);
    if (action) groups.mine.push({ task, action });
    else if (task.status === 'done' || task.declinedAt) groups.done.push(task);
    else groups.others.push(task);
  }
  return groups;
};
