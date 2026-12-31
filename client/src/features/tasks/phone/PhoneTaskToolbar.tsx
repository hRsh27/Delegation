import { useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SearchField } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { useStatCountFormat } from '../../../lib/statCount';
import type { TaskScopeKey } from '../TaskOptionsDialog';
import type { QuickFilterCounts, QuickFilterKey } from '../TaskQuickStats';

const TABS: { value: TaskScopeKey; label: string }[] = [
  { value: 'mine', label: 'My own' },
  { value: 'byMe', label: 'By me' },
  { value: 'all', label: 'All' },
];

const COUNTS: { key: QuickFilterKey; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'delayed', label: 'Late' },
  { key: 'due', label: 'On time' },
  { key: 'completed', label: 'Done' },
];

const ICON_BUTTON_CLASS =
  'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-secondary outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40';

interface PhoneTaskToolbarProps {
  scope?: { value: TaskScopeKey; onChange: (next: TaskScopeKey) => void };
  search: string;
  onSearch: (value: string) => void;
  /** The filter button and the floating create button. */
  actions: ReactNode;
  /** Sits under the tabs, such as a person picker. */
  extra?: ReactNode;
  counts: QuickFilterCounts;
  countsReady: boolean;
  quickFilter: QuickFilterKey | null;
  onQuickFilter: (key: QuickFilterKey) => void;
}

/** Whose work, search and filter in one line, with the four counts under it. A count filters the list. */
export const PhoneTaskToolbar = ({ scope, search, onSearch, actions, extra, counts, countsReady, quickFilter, onQuickFilter }: PhoneTaskToolbarProps) => {
  const [searching, setSearching] = useState(!!search);
  const formatCount = useStatCountFormat();
  const showSearch = searching || !scope;

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-3 flex min-h-12 items-center gap-1 border-b border-border/60 bg-surface pr-1.5 pl-4">
        {showSearch ? (
          <SearchField value={search} onChange={onSearch} label="Search delegations by title or description" placeholder="Search delegations" autoFocus={searching && !search} className="py-1.5" />
        ) : (
          <div role="group" aria-label="Show" className="flex min-w-0 flex-1 gap-5 self-stretch">
            {TABS.map(({ value, label }) => {
              const on = scope.value === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => { haptic('tap'); scope.onChange(value); }}
                  className={cn(
                    '-mb-px flex min-w-11 cursor-pointer items-center justify-center border-b-2 text-sm font-display outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
                    on ? 'border-primary-600 font-semibold text-primary-600 dark:border-primary-300 dark:text-primary-300' : 'border-transparent font-medium text-text-muted',
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        )}
        {scope && (
          <button
            type="button"
            aria-label={searching ? 'Close search' : 'Search'}
            onClick={() => { if (searching) onSearch(''); setSearching(!searching); }}
            className={ICON_BUTTON_CLASS}
          >
            {searching ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
          </button>
        )}
        {actions}
      </div>

      {extra}

      <div role="group" aria-label="Delegation figures" className="grid grid-cols-4 gap-1.5">
        {COUNTS.map(({ key, label }) => {
          const on = quickFilter === key;
          const late = key === 'delayed' && counts.delayed > 0;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => { haptic('tap'); onQuickFilter(key); }}
              className="group flex min-h-11 min-w-0 cursor-pointer items-center outline-none [-webkit-tap-highlight-color:transparent]"
            >
              <span
                className={cn(
                  'flex h-9 min-w-0 flex-1 items-center justify-center gap-1 rounded-full t-meta font-display font-medium transition-[background-color,color,scale] duration-150 ease-out group-active:scale-[0.985] group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40',
                  on ? 'bg-primary-600 text-white' : 'bg-surface text-text-secondary',
                )}
              >
                <span className="truncate">{label}</span>
                {countsReady && <b className={cn('shrink-0 font-bold tabular-nums', late && !on && 'text-alert dark:text-danger')}>{formatCount(counts[key])}</b>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
