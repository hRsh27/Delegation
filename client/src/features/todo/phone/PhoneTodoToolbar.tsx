import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { SearchField } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { useStatCountFormat } from '../../../lib/statCount';
import type { TodoQuickFilterCounts, TodoQuickFilterKey } from '../TodoQuickStats';

const COUNTS: { key: TodoQuickFilterKey; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'delayed', label: 'Late' },
  { key: 'due', label: 'Due' },
  { key: 'completed', label: 'Done' },
];

interface PhoneTodoToolbarProps {
  search: string;
  onSearch: (value: string) => void;
  /** The filter button. */
  action: ReactNode;
  counts: TodoQuickFilterCounts;
  countsReady: boolean;
  quickFilter: TodoQuickFilterKey | null;
  onQuickFilter: (key: TodoQuickFilterKey) => void;
}

/** Search and filter in one line, with the four counts under it. A count filters the list. */
export const PhoneTodoToolbar = ({ search, onSearch, action, counts, countsReady, quickFilter, onQuickFilter }: PhoneTodoToolbarProps) => {
  const formatCount = useStatCountFormat();
  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-3 flex items-center gap-1 border-b border-border/60 bg-surface py-2 pr-1.5 pl-3">
        <SearchField
          value={search}
          onChange={onSearch}
          label="Search your to-dos"
          placeholder="Search to-dos"
          className="[&_input]:border-transparent [&_input]:bg-coral-50 dark:[&_input]:bg-background"
        />
        {action}
      </div>

      <div role="group" aria-label="To-do figures" className="grid grid-cols-4 gap-1.5">
        {COUNTS.map(({ key, label }) => {
          const on = quickFilter === key;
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
                {countsReady && <b className={cn('shrink-0 font-bold tabular-nums', key === 'delayed' && counts.delayed > 0 && !on && 'text-alert dark:text-danger')}>{formatCount(counts[key])}</b>}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
