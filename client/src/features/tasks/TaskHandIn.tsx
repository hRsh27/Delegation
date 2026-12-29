import { formatDayTime } from '../../lib/dateFormat';
import { handInOf } from './taskStatusModel';
import type { Task } from '../../api/task';

interface TaskHandInProps {
  task: Task;
  nameOf: (id: string | null | undefined) => string | undefined;
}

/** What the team wrote when they finished: the first thing an approver needs to read. */
export const TaskHandIn = ({ task, nameOf }: TaskHandInProps) => {
  const handIn = handInOf(task);
  if (!handIn) return null;
  const by = handIn.changedByUser ? nameOf(handIn.changedByUser.id) ?? handIn.changedByUser.firstName : null;
  const askedEarlier = task.status === 'pending_approval' && !task.hodApprovedAt ? task.verificationNote : null;
  return (
    <section aria-label="What was done" className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-surface-hover/40 px-3 py-2.5">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 t-meta">
        <span className="font-display font-semibold text-text">What was done</span>
        <span className="tabular-nums text-text-muted">{[by, formatDayTime(new Date(handIn.createdAt))].filter(Boolean).join(', ')}</span>
      </p>
      <p className="t-card leading-relaxed whitespace-pre-wrap break-words text-text">{handIn.remark || 'No note was added.'}</p>
      {askedEarlier && <p className="t-meta break-words text-text-muted">Sent back before: {askedEarlier}</p>}
    </section>
  );
};
