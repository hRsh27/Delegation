import { dayLabel } from '../../components/activityTimeline/activityWords';
import type { Task } from '../../api/task';
import type { TaskSortKey } from './taskFilters';

export interface TaskDayGroup {
  key: string;
  /** "Created today", "Due Mon 4 Jan", "No due date". */
  label: string;
  /** The date itself, when the label only says today or yesterday. */
  date?: string;
  tasks: Task[];
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** A list in date order, cut into one group a day. Other orders have no days to cut at, so they stay one list. */
export const groupTasksByDay = (tasks: readonly Task[], sort: TaskSortKey): TaskDayGroup[] | null => {
  if (sort !== 'createdAt' && sort !== 'dueDate') return null;
  const verb = sort === 'createdAt' ? 'Created' : 'Due';
  const groups = new Map<string, TaskDayGroup>();
  for (const task of tasks) {
    const iso = task[sort];
    const day = iso ? new Date(iso) : null;
    const key = day ? dayKey(day) : 'none';
    const group = groups.get(key);
    if (group) {
      group.tasks.push(task);
      continue;
    }
    if (!day) {
      groups.set(key, { key, label: 'No due date', tasks: [task] });
      continue;
    }
    const { lead, full } = dayLabel(day);
    groups.set(key, lead ? { key, label: `${verb} ${lead.toLowerCase()}`, date: full, tasks: [task] } : { key, label: `${verb} ${full}`, tasks: [task] });
  }
  return [...groups.values()];
};
