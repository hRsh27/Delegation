import type { WorkGroup, WorkRow } from '../../../api/dashboard';
import { clockText, dayText } from '../../../lib/dayText';
import { roughSpan } from '../../../lib/duration';

/** Late work first, then what is due soonest. Work without a time comes last. */
export const workInOrder = (groups: readonly WorkGroup[]): WorkRow[] => {
  const dueAt = (row: WorkRow) => (row.dueAt ? Date.parse(row.dueAt) : Infinity);
  return groups.flatMap((g) => g.rows).sort((a, b) => {
    if (a.late !== b.late) return a.late ? -1 : 1;
    return dueAt(a) === dueAt(b) ? 0 : dueAt(a) - dueAt(b);
  });
};

/** "5 days late", "Today, 6:00 pm" or "Mon 4 Jan". */
export const workWhen = ({ dueAt, dueText, late }: Pick<WorkRow, 'dueAt' | 'dueText' | 'late'>, now: number): string => {
  if (!dueAt) return late ? 'Late' : dueText ?? 'No due date';
  const at = new Date(dueAt);
  if (late) return `${roughSpan(now - at.getTime())} late`;
  return at.toDateString() === new Date(now).toDateString() ? `Today, ${clockText(at)}` : dayText(at);
};
