import type { ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { Collapse, InlineError, PANEL_CLASS, RollingCount, Skeleton } from '../../components';
import { HistoryToggle } from './HistoryToggle';

const MONTH_FMT = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric', timeZone: 'UTC' });

interface HistoryMonthPanelProps<T> {
  month: string;
  open: boolean;
  onToggle: () => void;
  query: UseQueryResult<T[], unknown>;
  /** The days that have something to show. */
  days: readonly T[];
  total: number;
  /** What the total counts, for a screen reader. */
  noun: string;
  emptyText: string;
  children: (day: T, index: number) => ReactNode;
}

/** One month in a history, with its dates stacked inside. */
export const HistoryMonthPanel = <T,>({ month, open, onToggle, query, days, total, noun, emptyText, children }: HistoryMonthPanelProps<T>) => {
  const { data, isPending, isError, refetch } = query;
  const panelId = `history-month-${month}`;
  return (
    <section className={cn(PANEL_CLASS, 'min-w-0 overflow-hidden')}>
      <HistoryToggle level="month" open={open} controls={panelId} onToggle={onToggle} label={MONTH_FMT.format(new Date(`${month}-01T00:00:00.000Z`))}>
        {data && <span className="rounded-full bg-surface-hover px-2 text-text-secondary"><RollingCount value={total} /><span className="sr-only"> {noun}</span></span>}
      </HistoryToggle>
      <Collapse id={panelId} open={open}>
        {data ? (days.length > 0 ? days.map(children) : (
          <p className="border-t border-border/50 px-3 py-4 text-sm text-text-muted md:px-4">{emptyText}</p>
        )) : isError ? (
          <div className="p-3 md:p-4">
            <InlineError message="We couldn't load this month. Check your connection and try again." onRetry={() => void refetch()} />
          </div>
        ) : isPending && open ? (
          <div role="status" aria-label="Loading this month">
            {['w-24', 'w-32', 'w-28'].map((width) => (
              <div key={width} className="flex min-h-12 items-center border-t border-border/50 px-3 md:px-4"><Skeleton className={cn('h-4', width)} /></div>
            ))}
          </div>
        ) : null}
      </Collapse>
    </section>
  );
};
