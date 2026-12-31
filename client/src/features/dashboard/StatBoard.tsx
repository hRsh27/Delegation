import { memo } from 'react';
import { ChevronRight, Info, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CountUp } from '../../components/countUp';
import { MoveCards } from '../../components/moveCards';
import { Skeleton } from '../../components/skeleton';
import { useAuth } from '../../context/AuthContext';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { useSavedOrder } from '../../lib/savedOrder';
import { ModuleStatCard } from './ModuleStatCard';
import { StatLink } from './StatLink';
import type { BoardColumn, BoardSummary } from './boardTypes';

export type { BoardApprovalPart, BoardApprovals, BoardColumn, BoardPart, BoardRow, BoardSummary, BoardTone } from './boardTypes';

const COLS: Record<number, string> = {
  2: 'sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2',
  3: 'sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3',
  // Four across only from 1440px; narrower, each card would be too thin for its figure tiles.
  4: 'sm:grid-cols-2 min-[90rem]:grid-cols-4',
};

interface StatBoardProps {
  summary: BoardSummary;
  columns: readonly BoardColumn[];
  label: string;
  note?: string;
}

export const StatBoard = memo(({ summary, columns, label, note }: StatBoardProps) => {
  const SummaryIcon = summary.icon;
  const approvals = summary.approvals;
  const { user } = useAuth();
  // On a PC the approvals card leads the row, since it is the one that needs action.
  const approvalsLead = useMediaQuery('(min-width: 1024px)');
  const keys = columns.map(({ key }) => key);
  const usual = approvalsLead ? [...keys].sort((a, b) => Number(b === 'approvals') - Number(a === 'approvals')) : keys;
  const [order, move] = useSavedOrder(`tm-home-cards:${user?.id ?? 'anon'}`, usual);
  const columnOf = new Map(columns.map((column) => [column.key, column]));
  const odd = columns.length % 2 === 1;

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-3 lg:grid lg:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)]">
      {/* Phones skip the totals here (each card below carries its own); the note gets a quiet line of its own instead. */}
      {note && (
        <p className="flex items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2.5 t-meta text-text-secondary sm:hidden">
          <Info size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
          {note}
        </p>
      )}
      <section aria-label={`${summary.label} by area`} className="flex min-w-0 flex-col gap-3 rounded-2xl bg-primary-800 p-4 text-white max-sm:hidden sm:p-5 dark:bg-primary-700">
        <StatLink
          to={summary.href}
          aria-label={`${summary.label}: ${summary.failed ? 'could not load' : summary.loading ? 'loading' : summary.total}. ${summary.caption}. Open the full list`}
          className="-m-1 flex min-h-11 items-start justify-between gap-3 rounded-lg p-1 outline-none max-sm:hidden sm:min-h-0 transition-colors duration-150 hover:bg-white/5 focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <span className="flex min-w-0 flex-col gap-1">
            <span className="inline-flex items-center gap-2 t-meta font-display font-semibold text-white/80">
              <SummaryIcon size={16} className="shrink-0" aria-hidden="true" />
              {summary.label}
            </span>
          </span>
          {summary.loading
            ? <Skeleton className="h-8 w-12 bg-white/15" />
            : <span className="t-figure font-figure font-extrabold leading-none tabular-nums">{summary.failed ? '-' : <CountUp value={summary.total} />}</span>}
        </StatLink>

        <ul className="-mx-3 flex flex-col divide-y divide-white/10 border-y border-white/10 max-sm:hidden">
          {summary.parts.map((p) => {
            const Icon = p.icon;
            return (
              <li key={p.key}>
                <StatLink
                  to={p.href}
                  aria-label={`${summary.label}, ${p.label}: ${p.loading ? 'loading' : p.missing ? 'could not load' : p.value}. Open`}
                  className="group flex min-h-11 items-center gap-2.5 px-3 py-1.5 outline-none transition-colors duration-150 hover:bg-white/10 focus-visible:bg-white/10 active:bg-white/15"
                >
                  <Icon size={16} className="shrink-0 text-white/70" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate t-card font-display font-semibold">{p.label}</span>
                  {p.loading
                    ? <Skeleton className="h-4 w-6 bg-white/15" />
                    : <span className="t-card font-figure font-extrabold tabular-nums">{p.missing ? '-' : <CountUp value={p.value} />}</span>}
                  <ChevronRight size={16} className="shrink-0 text-white/60 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                </StatLink>
              </li>
            );
          })}
        </ul>

        {approvals && (
          <div className="-mx-3 px-3 max-sm:hidden">
            <StatLink
              to={approvals.href ?? summary.href}
              aria-label={`${approvals.label}: ${approvals.failed ? 'could not load' : approvals.value}. Open`}
              className="group -mx-1 flex min-h-11 items-center gap-2.5 rounded-lg px-1 outline-none sm:min-h-8 transition-colors duration-150 hover:bg-white/10 focus-visible:bg-white/10 active:bg-white/15"
            >
              <ShieldCheck size={16} className="shrink-0 text-white/70" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate t-card font-display font-semibold">{approvals.label}</span>
              {approvals.loading
                ? <Skeleton className="h-4 w-6 bg-white/15" />
                : <span className="t-card font-figure font-extrabold tabular-nums">{approvals.failed ? '-' : <CountUp value={approvals.value} />}</span>}
              <ChevronRight size={16} className="shrink-0 text-white/60 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
            </StatLink>
          </div>
        )}

        {note && <p className="t-meta text-white/60">{note}</p>}
      </section>

      <MoveCards
        grid
        cards={order.map((key, index) => ({
          id: key,
          node: <ModuleStatCard column={columnOf.get(key)!} className="h-full" />,
          className: odd && index === order.length - 1 ? 'lg:col-span-2 xl:col-span-1' : undefined,
        }))}
        onMove={move}
        className={cn('grid-cols-1 gap-3', COLS[columns.length] ?? COLS[4])}
      />
    </div>
  );
});
StatBoard.displayName = 'StatBoard';
