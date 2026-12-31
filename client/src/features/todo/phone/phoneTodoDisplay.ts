import { formatClock12 } from '../../../lib/dateFormat';
import { roughSpan } from '../../../lib/duration';
import { dueLabel, relativeDayLabel } from '../todoDate';
import { dueBucketOf, type TodoDueBucket } from '../todoGroups';
import type { Todo } from '../../../api/todos';

const WEEKDAY = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });

/** When a row is due. Under a "Today" or "Tomorrow" heading the day is already said, so only the time is left. */
export const phoneTodoDue = (todo: Todo, now: Date, underHeading: boolean): { text: string; late: boolean } | null => {
  if (!todo.dueDate || todo.completed) return null;
  const due = new Date(todo.dueDate);
  const bucket: TodoDueBucket = dueBucketOf(todo, now);
  if (bucket === 'overdue') return { text: `${roughSpan(now.getTime() - due.getTime())} late`, late: true };
  if (bucket === 'later') return { text: `${WEEKDAY.format(due)} ${dueLabel(due)}`, late: false };
  return { text: underHeading ? formatClock12(due) : dueLabel(due), late: false };
};

/** "Yesterday, 6:00 PM" for the to-do's own page; other days keep their date. */
export const nearDueText = (due: Date, now: Date): string | undefined =>
  ['Yesterday', 'Today', 'Tomorrow'].includes(relativeDayLabel(due, now)) ? dueLabel(due) : undefined;
