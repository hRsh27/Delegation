import { memo } from 'react';
import { Link } from 'react-router';
import { ApprovalStatusChip } from '../../components';
import type { MissedRun } from '../../api/checklistMissed';
import { runNoun } from '../checklist/pointsScore';
import { RECURRENCE_LABEL } from '../checklist/recurrenceRegistry';

/** One checklist or audit nobody sent in: whose it was, where, and how far it got. The whole card opens it. */
export const MissedCard = memo(function MissedCard({ run }: { run: MissedRun }) {
  const { id, title, storeName, assigneeNames, doneItems, totalItems, recurrence } = run;
  return (
    <li className="relative flex min-w-0 flex-col gap-1 border-t border-border/50 p-3 transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/60 md:rounded-2xl md:border md:border-transparent md:bg-surface md:shadow-card pointer-fine:md:hover:border-border-hover pointer-fine:md:hover:bg-surface [contain-intrinsic-size:auto_6rem] [content-visibility:auto]">
      <Link
        viewTransition
        to={`/checklists/${id}`}
        className="line-clamp-2 min-w-0 break-words t-card font-display font-semibold text-text outline-none after:absolute after:inset-0 after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-primary-500/40 md:after:rounded-2xl"
      >
        {title}
      </Link>
      <span className="truncate t-meta text-text-muted">{[assigneeNames.join(', ') || 'Nobody assigned', storeName].filter(Boolean).join(' · ')}</span>
      <div className="mt-auto flex min-w-0 items-center justify-between gap-2 pt-1 t-meta font-display">
        <span className="flex min-w-0 items-center gap-2">
          <ApprovalStatusChip status="MISSED" />
          <span className="truncate text-text-muted">{RECURRENCE_LABEL[recurrence]} {runNoun(run)}</span>
        </span>
        <span className="shrink-0 tabular-nums text-text-muted">{doneItems} of {totalItems} filled</span>
      </div>
    </li>
  );
});
