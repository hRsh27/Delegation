import type { Task } from '../../api/task';
import { orgDayKey } from '../checklist/orgTime';

export type TaskNews = 'revised' | 'new';

/** The one thing worth a chip of its own. Work to do again matters more than work that is new. */
export const taskNewsOf = (task: Pick<Task, 'status' | 'declinedAt' | 'createdAt' | 'raiserComplaint'>, now: number): TaskNews | null => {
  if (task.status === 'draft' || task.status === 'done' || task.declinedAt) return null;
  if (task.raiserComplaint) return 'revised';
  return orgDayKey(new Date(task.createdAt).getTime()) === orgDayKey(now) ? 'new' : null;
};
