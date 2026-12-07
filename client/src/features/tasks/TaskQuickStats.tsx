import { cn } from '@/lib/utils';
import { Skeleton } from '../../components';
import { StatusFigureStats, type StatusFigureItem } from "../dashboard/StatusFigureStats";

export type QuickFilterKey = 'pending' | 'completed' | 'due' | 'delayed';

export interface QuickFilterCounts {
  pending: number;
  completed: number;
  due: number;
  delayed: number;
}

const ITEMS: readonly StatusFigureItem<QuickFilterKey>[] = [
  { key: 'pending', kind: 'pending', label: 'Pending', short: 'Pend', help: 'Delegations still open. Tap to show only these, tap again to show all.' },
  { key: 'completed', kind: 'completed', label: 'Completed', short: 'Done', help: 'Delegations that are finished, including ones waiting for approval. Tap to show only these, tap again to show all.' },
  { key: 'due', kind: 'due', label: 'On time', short: 'On time', help: 'Delegations still open and not past their deadline. Tap to show only these, tap again to show all.' },
  { key: 'delayed', kind: 'late', label: 'Delayed', short: 'Late', help: 'Delegations past their deadline. Tap to show only these, tap again to show all.' },
];

const PHONE_ITEMS: readonly { key: QuickFilterKey; label: string; tone: (count: number) => string }[] = [
  { key: 'pending', label: 'Pending', tone: () => 'text-text' },
  { key: 'completed', label: 'Done', tone: () => 'text-success' },
  { key: 'delayed', label: 'Delayed', tone: (count) => (count > 0 ? 'text-danger' : 'text-text') },
];

interface TaskQuickStatsProps {
  counts: QuickFilterCounts;
  total: number;
  active: QuickFilterKey | null;
  onToggle: (key: QuickFilterKey) => void;
  onClear?: () => void;
  isLoading?: boolean;
  error?: boolean;
  onRetry?: () => void;
}

const PhoneStrip = ({ counts, active, onToggle, isLoading }: Pick<TaskQuickStatsProps, 'counts' | 'active' | 'onToggle' | 'isLoading'>) => (
  <div role="group" aria-label="Delegation figures" className="grid grid-cols-3 divide-x divide-border/60 overflow-hidden rounded-2xl border border-border/60 bg-surface sm:hidden">
    {PHONE_ITEMS.map(({ key, label, tone }) => (
      <button
        key={key}
        type="button"
        aria-pressed={active === key}
        aria-label={`${label}, ${counts[key]}`}
        onClick={() => onToggle(key)}
        className={cn(
          'flex min-h-16 cursor-pointer flex-col items-center justify-center gap-0.5 px-2 py-3 outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 active:bg-surface-hover [-webkit-tap-highlight-color:transparent]',
          active === key && 'bg-primary-500/10',
        )}
      >
        {isLoading ? <Skeleton className="h-6 w-8 rounded-md" /> : <span className={cn('t-stat font-display tabular-nums', tone(counts[key]))}>{counts[key]}</span>}
        <span className={cn('t-meta font-display font-semibold', key === 'completed' ? 'text-success' : 'text-text-secondary')}>{label}</span>
      </button>
    ))}
  </div>
);

export const TaskQuickStats = ({ counts, total, active, onToggle, isLoading, error, onRetry }: TaskQuickStatsProps) => {
  const figures = <StatusFigureStats items={ITEMS} counts={counts} total={total} active={active} onToggle={onToggle} isLoading={isLoading} error={error} onRetry={onRetry} label="Delegation figures" phoneCompact phoneNoIcon />;
  return error ? figures : (
    <>
      <PhoneStrip counts={counts} active={active} onToggle={onToggle} isLoading={isLoading} />
      <div className="hidden sm:block">{figures}</div>
    </>
  );
};
