import { useMemo, useState, type ReactNode } from 'react';
import { ChevronDown, FilterX, ListTodo, Trash2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Collapse, InlineError, RollingCount, Skeleton, SmoothRows } from '../../../components';
import { useSharedNow } from '../../../lib/useSharedNow';
import { useDeleteTodoMutation } from '../hook';
import { groupTodosByDue } from '../todoGroups';
import { useClearCompleted } from '../useClearCompleted';
import { PhoneTodoDetail } from './PhoneTodoDetail';
import { PhoneTodoRow } from './PhoneTodoRow';
import { useCompleteTodo } from './useCompleteTodo';
import type { TodoQuickFilterKey } from '../TodoQuickStats';
import type { TodoSortKey } from '../todoSort';
import type { Todo } from '../../../api/todos';

const DONE_PREVIEW = 5;
const GROUP_CLASS = 'overflow-clip rounded-2xl bg-surface';
const HEADING_CLASS = 'flex items-center gap-1.5 px-1 t-meta font-display font-semibold text-text-secondary';
const TEXT_BUTTON_CLASS = 'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]';

const Count = ({ value, tally }: { value: number; tally?: boolean }) => (
  <span className="font-medium tabular-nums text-text-light" data-tally={tally ? '' : undefined}><RollingCount value={value} /></span>
);

const Blank = ({ icon: Icon, title, text, children }: { icon: LucideIcon; title: string; text: string; children?: ReactNode }) => (
  <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-1.5 px-8 text-center">
    <span className="mb-1.5 flex size-14 items-center justify-center rounded-full bg-primary-500/15 text-primary-700 dark:bg-primary-500/25 dark:text-primary-200" aria-hidden="true">
      <Icon className="size-6" />
    </span>
    <h2 className="t-section font-display font-semibold text-text">{title}</h2>
    <p className="text-sm text-balance text-text-muted">{text}</p>
    {children}
  </div>
);

interface PhoneTodoListProps {
  /** Every to-do, so an open one stays open when a filter would hide it. */
  allTodos: readonly Todo[];
  todos: readonly Todo[];
  sort: TodoSortKey;
  quickFilter: TodoQuickFilterKey | null;
  filtered: boolean;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
}

/** To-dos on a phone, split by the day they are due, with the finished ones at the end. */
export const PhoneTodoList = ({ allTodos, todos, sort, quickFilter, filtered, isPending, isError, onRetry, onClearFilters }: PhoneTodoListProps) => {
  const now = new Date(useSharedNow());
  const [openId, setOpenId] = useState<string | null>(null);
  const [doneOpen, setDoneOpen] = useState(true);
  const [allDone, setAllDone] = useState(false);
  const complete = useCompleteTodo();
  const { mutate: remove } = useDeleteTodoMutation();
  const { clear, isClearing } = useClearCompleted();
  const { pending, done } = useMemo(() => ({
    pending: todos.filter((t) => !t.completed),
    done: todos.filter((t) => t.completed),
  }), [todos]);

  const opened = openId === null ? undefined : allTodos.find((t) => t.id === openId);
  const detail = opened && <PhoneTodoDetail key={opened.id} todo={opened} onClose={() => setOpenId(null)} />;

  if (isPending) return <PhoneTodoListSkeleton />;
  if (isError) return <InlineError message="Couldn't load your to-dos. Check your connection and try again." onRetry={onRetry} />;
  if (todos.length === 0) {
    return (
      <>
        {filtered ? (
          <Blank icon={FilterX} title="Nothing matches" text="No to-dos fit these filters.">
            <Button variant="outline" className="mt-2 h-11 font-display" onClick={onClearFilters}>Clear filters</Button>
          </Blank>
        ) : (
          <Blank icon={ListTodo} title="Your list is empty" text="Tap + to add a to-do. Tick it off here when it is done." />
        )}
        {detail}
      </>
    );
  }

  const byDay = sort === 'due';
  const groups = byDay ? groupTodosByDue(pending, now).map((group) => (group.key === 'none' ? { ...group, label: 'No date' } : group)) : pending.length ? [{ key: 'pending', label: 'Pending', todos: pending }] : [];
  // A new filter or order starts the list again; only what is added, ticked or deleted moves.
  const listKey = `${sort}|${quickFilter ?? ''}`;
  const rows = (items: readonly Todo[]) => (
    <SmoothRows items={items} rowKey={(todo) => todo.id} className={GROUP_CLASS}>
      {(todo, i) => (
        <PhoneTodoRow
          todo={todo}
          now={now}
          underHeading={byDay}
          last={i === items.length - 1}
          onOpen={() => setOpenId(todo.id)}
          onComplete={complete}
          onDelete={() => remove(todo.id)}
        />
      )}
    </SmoothRows>
  );
  const foldable = quickFilter !== 'completed';
  const doneShown = !foldable || doneOpen;

  return (
    <div key={listKey} className="flex flex-col gap-4">
      {groups.map((group) => (
        <section key={group.key} aria-label={group.label} className="flex flex-col gap-1.5">
          <h2 className={HEADING_CLASS}>{group.label} <Count value={group.todos.length} /></h2>
          {rows(group.todos)}
        </section>
      ))}

      {pending.length === 0 && quickFilter === null && !filtered && (
        <p className={cn(GROUP_CLASS, 'px-4 py-5 text-center text-sm text-text-muted')}>Nothing left to do. Tap + to add one.</p>
      )}

      {done.length > 0 && (
        <section aria-label="Done" className="flex flex-col">
          <div className="flex items-center justify-between gap-2">
            {foldable ? (
              <h2>
                <button type="button" aria-expanded={doneShown} onClick={() => setDoneOpen(!doneOpen)} className={cn(HEADING_CLASS, TEXT_BUTTON_CLASS)}>
                  Done <Count tally value={done.length} />
                  <ChevronDown className={cn('size-4 text-text-light transition-transform duration-150', doneShown && 'rotate-180')} aria-hidden="true" />
                </button>
              </h2>
            ) : <h2 className={HEADING_CLASS}>Done <Count value={done.length} /></h2>}
            {doneShown && (
              <button type="button" disabled={isClearing} onClick={() => void clear(done)} className={cn(TEXT_BUTTON_CLASS, 'px-1 t-meta font-display font-semibold text-text-muted active:text-danger disabled:opacity-50')}>
                <Trash2 className="size-3.5" aria-hidden="true" />
                Clear completed
              </button>
            )}
          </div>
          <Collapse open={doneShown}>
            {rows(allDone ? done : done.slice(0, DONE_PREVIEW))}
            {done.length > DONE_PREVIEW && (
              <button type="button" aria-expanded={allDone} onClick={() => setAllDone(!allDone)} className={cn(TEXT_BUTTON_CLASS, 'w-full justify-center t-meta font-display font-semibold text-text-muted')}>
                {allDone ? 'Show fewer' : `Show ${done.length - DONE_PREVIEW} more`}
              </button>
            )}
          </Collapse>
        </section>
      )}
      {detail}
    </div>
  );
};

const PhoneTodoListSkeleton = () => (
  <div role="status" aria-label="Loading your to-dos" className="flex flex-col gap-2">
    <Skeleton className="ml-1 h-3 w-14 rounded-md" />
    <ul className={cn(GROUP_CLASS, 'divide-y divide-border/50')}>
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className="flex min-h-15 items-center gap-4 px-3.5">
          <Skeleton className="size-6 shrink-0 rounded-full" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-3/4 rounded-md" />
            <Skeleton className="h-3 w-1/3 rounded-md" />
          </div>
        </li>
      ))}
    </ul>
  </div>
);
