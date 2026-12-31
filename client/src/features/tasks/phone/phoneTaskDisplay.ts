import { Bell, Hourglass, type LucideIcon } from 'lucide-react';
import { getStatusChipMeta } from '../../../components/statusChip';
import type { Task } from '../../../api/task';
import { formatShortDate, taskAssigneeIds } from '../cardFields';
import { roughSpan } from '../../../lib/duration';
import { isOverdueTask } from '../taskFilters';
import { STATUS_LABEL, TASK_CHIP_KEY } from '../taskDisplay';

/** The page behind the white groups. Dark mode already has a darker page than its cards. */
export const PHONE_PAGE_TINT = 'bg-coral-50 dark:bg-background';

export interface PhoneStatus {
  label: string;
  icon: LucideIcon;
  tone: string;
}

export const phoneStatusOf = (task: Task, needsMyDecision = false): PhoneStatus => {
  if (task.declinedAt) return getStatusChipMeta('declined');
  if (task.awaitingHeadApproval) {
    return needsMyDecision
      ? { label: 'Needs your decision', icon: Bell, tone: 'bg-alert' }
      : { label: 'Waiting for the head', icon: Hourglass, tone: 'bg-status-verify' };
  }
  return { ...getStatusChipMeta(TASK_CHIP_KEY[task.status]), label: STATUS_LABEL[task.status] };
};

export const phoneDue = (task: Task, now: number): { text: string; late: boolean } => {
  if (!task.dueDate) return { text: 'No due date', late: false };
  const due = new Date(task.dueDate);
  if (isOverdueTask(task)) return { text: `${roughSpan(now - due.getTime())} late`, late: true };
  const today = due.toDateString() === new Date(now).toDateString();
  return { text: today ? 'Due today' : `Due ${formatShortDate(task.dueDate)}`, late: false };
};

/** The people on it, the viewer first: "You +2". */
export const phonePeople = (task: Task, userId: string | undefined, nameOf: (id: string) => string | undefined) => {
  const ids = taskAssigneeIds(task);
  const ordered = userId && ids.includes(userId) ? [userId, ...ids.filter((id) => id !== userId)] : ids;
  const names = ordered.map((id) => nameOf(id) ?? 'Someone');
  const [first] = ordered;
  const lead = !first ? 'Not assigned' : first === userId ? 'You' : names[0]!;
  return { names, label: ordered.length > 1 ? `${lead} +${ordered.length - 1}` : lead };
};
