import { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { complianceToneClass, formatDateLocal } from '../checklist/checklistDisplay';
import { personKeyOf, type ChecklistRow } from './verificationModel';

const personNameOf = (row: ChecklistRow): string => row.instance.submittedByName ?? row.assigneeNames[0] ?? 'Unassigned';

interface ReviewRailProps {
  rows: readonly ChecklistRow[];
  openRow: ChecklistRow;
  onOpen: (id: string) => void;
}

const RailItem = ({ row, active, onOpen }: { row: ChecklistRow; active: boolean; onOpen: (id: string) => void }) => {
  const percent = row.risk.compliance ?? 100;
  const when = row.instance.submittedAt ? formatDateLocal(row.instance.submittedAt) : null;
  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(row.id)}
        aria-current={active ? 'true' : undefined}
        className={cn(
          'flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985]',
          active ? 'border-primary-500/40 bg-primary-500/10' : 'border-transparent hover:border-border-hover hover:bg-surface-hover/60',
        )}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="t-card font-display font-semibold leading-snug text-text line-clamp-2">{row.instance.title}</span>
          <span className="truncate t-meta font-display text-text-muted">
            {[row.storeName, when].filter(Boolean).join(' · ')}
          </span>
        </span>
        <span className={cn('shrink-0 t-meta font-display font-bold tabular-nums', complianceToneClass(percent))}>{percent}%</span>
      </button>
    </li>
  );
};

/** Desktop side list next to an open review: the same person's runs first, then everyone else's. */
export const ReviewRail = memo(function ReviewRail({ rows, openRow, onOpen }: ReviewRailProps) {
  const person = personKeyOf(openRow);
  const [mine, others] = useMemo(() => {
    const own: ChecklistRow[] = [];
    const rest: ChecklistRow[] = [];
    for (const r of rows) (personKeyOf(r) === person ? own : rest).push(r);
    return [own, rest];
  }, [rows, person]);

  const section = (label: string, list: ChecklistRow[]) => list.length > 0 && (
    <section className="flex flex-col gap-1" aria-label={label}>
      <h3 className="flex items-center justify-between gap-2 px-3 t-meta font-display font-semibold text-text-secondary">
        <span className="truncate">{label}</span>
        <span className="shrink-0 rounded-full bg-surface-hover px-1.5 tabular-nums text-text-muted">{list.length}</span>
      </h3>
      <ul className="flex flex-col gap-1">
        {list.map((r) => <RailItem key={r.id} row={r} active={r.id === openRow.id} onOpen={onOpen} />)}
      </ul>
    </section>
  );

  return (
    <nav
      aria-label="Checklists waiting"
      className="hidden lg:sticky lg:top-0 lg:flex lg:max-h-[calc(100dvh-7.5rem)] lg:flex-col lg:gap-4 lg:overflow-y-auto lg:rounded-2xl lg:border lg:border-border/60 lg:bg-surface lg:p-2 lg:py-3"
    >
      {section(personNameOf(openRow), mine.length > 0 ? mine : [openRow])}
      {section('Others waiting', others)}
    </nav>
  );
});
