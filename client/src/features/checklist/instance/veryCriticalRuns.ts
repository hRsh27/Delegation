import type { ChecklistInstance } from '../../../api/checklistInstances';
import { formatDueShort, getInstanceView } from '../checklistDisplay';

export interface VeryCriticalRow {
  run: ChecklistInstance;
  label: string;
  urgent: boolean;
}

const standing = (run: ChecklistInstance, now: number): Omit<VeryCriticalRow, 'run'> => {
  const view = getInstanceView(run, now);
  if (run.verificationStatus === 'REJECTED') return { label: 'Sent back', urgent: true };
  if (view.closed) return { label: 'Missed', urgent: true };
  if (view.isComplete) return { label: 'Filled in, not submitted', urgent: view.overdue };
  const progress = view.done > 0 ? `, ${view.done} of ${view.total} done` : '';
  if (view.overdue) return { label: `Late${progress}`, urgent: true };
  const due = formatDueShort(run);
  return { label: `${due ? `Due by ${due}` : 'Due today'}${progress}`, urgent: false };
};

/** What is left of today's very critical work: late and missed first, then by closing time. */
export const veryCriticalRows = (runs: readonly ChecklistInstance[], now: number): { left: VeryCriticalRow[]; done: number } => {
  const left = runs
    .filter((run) => run.verificationStatus === 'REJECTED' || getInstanceView(run, now).chipStatus !== 'completed')
    .map((run) => ({ run, ...standing(run, now) }))
    .sort((a, b) => Number(b.urgent) - Number(a.urgent) || (a.run.cutoffTime ?? '24:00').localeCompare(b.run.cutoffTime ?? '24:00') || a.run.title.localeCompare(b.run.title));
  return { left, done: runs.length - left.length };
};
