import { useId } from 'react';
import { cn } from '@/lib/utils';
import { RollingCount } from '../../components';
import { TogglePill } from '../../components/slidingTabs';
import type { QueueTab } from './verificationModel';

const TABS: readonly { value: QueueTab; label: string; short?: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'checklists', label: 'Checklists' },
  { value: 'tickets', label: 'Tickets' },
  { value: 'delegations', label: 'Delegations', short: 'Tasks' },
];

interface QueueTabBarProps {
  tab: QueueTab;
  counts: Record<QueueTab, number> | null;
  onChange: (tab: QueueTab) => void;
}

/** The four queue sections as one pill bar. On phones it becomes four equal cells, label over count. */
export const QueueTabBar = ({ tab, counts, onChange }: QueueTabBarProps) => {
  const pillId = useId();
  return (
    <div role="tablist" aria-label="Review sections" className="flex min-w-0 shrink-0 items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-border/60 bg-surface-hover/50 p-1 max-lg:w-full max-sm:grid max-sm:grid-cols-4 max-sm:rounded-2xl">
      {TABS.map(({ value, label, short }) => {
        const on = value === tab;
        return (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(value)}
            className={cn(
              'relative flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 max-sm:h-auto max-sm:min-h-11 max-sm:min-w-0 max-sm:flex-col max-sm:justify-center max-sm:gap-0 max-sm:rounded-xl max-sm:px-1 max-sm:py-1 t-meta font-display font-semibold outline-none transition-[color,background-color,border-color,scale] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] pointer-coarse:h-11 [-webkit-tap-highlight-color:transparent]',
              on ? 'text-text' : 'text-text-muted hover:text-text',
            )}
          >
            {on && <TogglePill id={pillId} className="max-sm:rounded-xl" />}
            {short ? (
              <span className="relative z-10 max-w-full truncate">
                <span className="sm:hidden" aria-hidden>{short}</span>
                <span className="max-sm:sr-only">{label}</span>
              </span>
            ) : <span className="relative z-10 max-w-full truncate">{label}</span>}
            <span className={cn('relative z-10 min-w-6 rounded-full px-1.5 text-center tabular-nums max-sm:bg-transparent max-sm:px-0 max-sm:font-bold', on ? 'bg-primary-500/15 text-primary-700 dark:text-primary-300' : 'bg-surface-hover text-text-muted')}>
              {counts ? <RollingCount value={counts[value]} /> : '–'}
            </span>
          </button>
        );
      })}
    </div>
  );
};
