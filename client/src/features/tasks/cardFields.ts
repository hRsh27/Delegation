import { getTaskChecklistProgress } from '../../lib/checklistProgress';
import { formatDayMonth, formatDayTime, formatDayYearTime } from '../../lib/dateFormat';
import { useEffect, useState } from 'react';
import { Bug, UserCheck, type LucideIcon } from 'lucide-react';
import type { Task } from '../../api/task';

export type CardFieldKey =
  | 'status'
  | 'raisedBy'
  | 'assignee'
  | 'dueDate'
  | 'subtasks'
  | 'priority'
  | 'category'
  | 'department'
  | 'updated';

export const CARD_FIELD_CONFIG: { key: CardFieldKey; label: string }[] = [
  { key: 'status', label: 'Status' },
  { key: 'raisedBy', label: 'Given by' },
  { key: 'assignee', label: 'Given to' },
  { key: 'dueDate', label: 'Due date' },
  { key: 'subtasks', label: 'Checklist' },
  { key: 'priority', label: 'Priority' },
  { key: 'category', label: 'Kind' },
  { key: 'department', label: 'Department' },
  { key: 'updated', label: 'Updated' },
];

export type CardFieldVisibility = Record<CardFieldKey, boolean>;

const DEFAULT_VISIBILITY: CardFieldVisibility = {
  status: true,
  raisedBy: true,
  assignee: true,
  dueDate: true,
  subtasks: true,
  priority: true,
  category: false,
  department: true,
  updated: false,
};

const STORAGE_KEY = 'taskmatrix:card-fields';

export const useCardFieldVisibility = () => {
  const [visibility, setVisibility] = useState<CardFieldVisibility>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? { ...DEFAULT_VISIBILITY, ...JSON.parse(raw) } : DEFAULT_VISIBILITY;
    } catch {
      return DEFAULT_VISIBILITY;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(visibility));
    } catch {
    }
  }, [visibility]);

  const toggle = (key: CardFieldKey) => setVisibility(v => ({ ...v, [key]: !v[key] }));
  
  return { visibility, toggle };
};

export const CATEGORY_CONFIG: Record<Task['category'], { label: string; icon: LucideIcon; solid: string }> = {
  issue: { label: 'Issue', icon: Bug, solid: 'bg-alert' },
  delegation: { label: 'Delegation', icon: UserCheck, solid: 'bg-info' },
};

export const subtaskProgress = (task: { checklists?: { items: { isDone: boolean }[] }[]; checklistSummary?: { total: number; done: number } }) => {
  if (!task.checklists?.length && task.checklistSummary) return task.checklistSummary.total > 0 ? { done: task.checklistSummary.done, total: task.checklistSummary.total } : null;
  const items = (task.checklists ?? []).flatMap(c => c.items);
  if (items.length === 0) return null;
  return { done: items.filter(i => i.isDone).length, total: items.length };
};

export const formatShortDate = (iso: string) => formatDayMonth(new Date(iso));

/** When it was created, with the year only when it is not this year. */
export const createdOn = (task: Pick<Task, 'createdAt'>) => formatDayYearTime(new Date(task.createdAt));

export const formatShortDateTime = (iso: string) => formatDayTime(new Date(iso));

export const taskAssigneeIds = (task: Pick<Task, 'assigneeId' | 'additionalAssigneeIds'>): string[] =>
  [task.assigneeId, ...(task.additionalAssigneeIds ?? [])].filter((id): id is string => !!id);

/** The quiet line under a card's title, with only the facts switched on. */
export const taskCardMeta = (task: Task, fields: CardFieldVisibility, names: { assignees: string[]; department?: string; raisedBy?: string }): string => {
  const { progress } = getTaskChecklistProgress(task);
  return [
    fields.dueDate && task.dueDate && `Due ${formatShortDate(task.dueDate)}`,
    fields.assignee && (names.assignees.length ? names.assignees.join(', ') : 'Unassigned'),
    fields.department && names.department,
    fields.subtasks && progress !== null && `${progress}% checked`,
    fields.raisedBy && names.raisedBy && `By ${names.raisedBy.split(' ')[0]}`,
    fields.updated && `Updated ${formatShortDateTime(task.updatedAt)}`,
  ].filter(Boolean).join(' • ');
};
