import { useState } from 'react';
import { Check, ListFilter } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Modal } from '../../../components';
import { CountBadge } from '../../../components/countBadge';
import { PrioritySelect } from '../../../components/priorityChip';
import { haptic } from '../../../lib/haptics';
import { PRIORITY_MAP } from '../../tasks/taskDisplay';
import { TODO_SORT_LABEL, type TodoPriorityFilter, type TodoSortKey } from '../todoSort';

const PRIORITY_OPTIONS = (['low', 'medium', 'high'] as const).map((value) => {
  const { label, solid, icon } = PRIORITY_MAP[value];
  return { value: value as TodoPriorityFilter, label, solid, icon, level: value };
});
const SORT_KEYS = Object.keys(TODO_SORT_LABEL) as TodoSortKey[];

interface PhoneTodoFilterProps {
  priority: TodoPriorityFilter;
  onPriority: (next: TodoPriorityFilter) => void;
  sort: TodoSortKey;
  onSort: (next: TodoSortKey) => void;
  onReset: () => void;
  canReset: boolean;
  shownCount: number;
}

export const PhoneTodoFilter = ({ priority, onPriority, sort, onSort, onReset, canReset, shownCount }: PhoneTodoFilterProps) => {
  const [open, setOpen] = useState(false);
  const active = priority === 'all' ? 0 : 1;
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={active ? 'Filter and sort, 1 active' : 'Filter and sort'}
        className="relative flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-text-secondary outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40"
      >
        <ListFilter size={18} aria-hidden="true" />
        <CountBadge count={active} className="pointer-events-none absolute top-0.5 right-0.5 h-4 min-w-4" />
      </button>
      <Modal
        open={open}
        onClose={close}
        title="Filter and sort"
        closeButtonClassName="sr-only focus-visible:not-sr-only"
        headerClassName="border-b-0 pb-2"
        bodyClassName="gap-4 px-0 py-0"
        footerClassName="border-t-0"
        footer={(
          <div className="flex w-full gap-2">
            <Button size="lg" variant="outline" className="shrink-0 px-5 font-display" disabled={!canReset} onClick={onReset}>Reset</Button>
            <Button size="lg" className="min-w-0 flex-1 font-display" onClick={close}>
              Show {shownCount} {shownCount === 1 ? 'to-do' : 'to-dos'}
            </Button>
          </div>
        )}
      >
        <div className="flex flex-col gap-2 px-5">
          <span className="t-label">Priority</span>
          <PrioritySelect value={priority} options={PRIORITY_OPTIONS} onChange={(next) => { haptic('tap'); onPriority(next === priority ? 'all' : next); }} />
        </div>
        <div className="flex flex-col pl-5">
          <span id="todo-sort" className="t-label">Sort by</span>
          <div role="radiogroup" aria-labelledby="todo-sort" className="flex flex-col divide-y divide-border/50">
            {SORT_KEYS.map((key) => {
              const on = sort === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => { haptic('tap'); onSort(key); }}
                  className={cn('flex min-h-12 w-full cursor-pointer items-center gap-3 py-2 pr-5 text-left text-base text-text outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]', on && 'font-semibold')}
                >
                  <span className="min-w-0 flex-1">{TODO_SORT_LABEL[key]}</span>
                  {on && <Check size={18} className="shrink-0 text-primary-600 dark:text-primary-300" aria-hidden="true" />}
                </button>
              );
            })}
          </div>
        </div>
      </Modal>
    </>
  );
};
