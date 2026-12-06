import { cn } from '@/lib/utils';
import type { QueueTab } from './verificationModel';

const TABS: readonly { value: QueueTab; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'checklists', label: 'Checklists' },
  { value: 'tickets', label: 'Tickets' },
  { value: 'delegations', label: 'Delegations' },
];

interface QueueTabBarProps {
  tab: QueueTab;
  counts: Record<QueueTab, number> | null;
  onChange: (tab: QueueTab) => void;
}

/** The four queue sections as one pill bar. It scrolls sideways on narrow phones instead of wrapping. */
export const QueueTabBar = ({ tab, counts, onChange }: QueueTabBarProps) => (
  <div role="tablist" aria-label="Review sections" className="flex min-w-0 shrink-0 items-center gap-1 overflow-x-auto no-scrollbar rounded-full border border-border/60 bg-surface-hover/50 p-1 max-lg:w-full">
    {TABS.map(({ value, label }) => {
      const on = value === tab;
      return (
        <button
          key={value}
          type="button"
          role="tab"
          aria-selected={on}
          onClick={() => onChange(value)}
          className={cn(
            'flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 t-meta font-display font-semibold outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] pointer-coarse:h-11 [-webkit-tap-highlight-color:transparent]',
            on ? 'bg-surface text-text ring-1 ring-border/60' : 'text-text-muted hover:text-text',
          )}
        >
          {label}
          <span className={cn('min-w-6 rounded-full px-1.5 text-center tabular-nums', on ? 'bg-primary-500/15 text-primary-700 dark:text-primary-300' : 'bg-surface-hover text-text-muted')}>
            {counts ? counts[value] : '–'}
          </span>
        </button>
      );
    })}
  </div>
);
