import type { StatusChipStatus } from '../../components';
import type { Todo } from '../../api/todos';
import { dueBucketOf } from './todoGroups';
import { isOverdueTodo } from './todoQuickFilters';

export type TodoStatusKey = 'done' | 'overdue' | 'today' | 'open';

export const TODO_STATUS_META: Record<TodoStatusKey, { label: string; chip: StatusChipStatus }> = {
  done: { label: 'Done', chip: 'completed' },
  overdue: { label: 'Overdue', chip: 'overdue' },
  today: { label: 'Due today', chip: 'due' },
  open: { label: 'Open', chip: 'open' },
};

const STATUS_RULES: readonly (readonly [TodoStatusKey, (t: Todo) => boolean])[] = [
  ['done', (t) => t.completed],
  ['overdue', isOverdueTodo],
  ['today', (t) => dueBucketOf(t) === 'today'],
];

export const todoStatusOf = (todo: Todo): TodoStatusKey => STATUS_RULES.find(([, matches]) => matches(todo))?.[0] ?? 'open';
