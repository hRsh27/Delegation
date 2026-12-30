import { useDeferredValue, useMemo, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Building2, CalendarDays, Clock3, SearchX, Users, type LucideIcon } from 'lucide-react';
import {
  Button, CardFact, CardFacts, CardMenu, CompactCard, CompactCardSkeleton, COMPACT_CARD_ACTION, COMPACT_CARD_NAME, COMPACT_CARD_TITLE, COMPACT_GRID,
  EmptyState, IconChip, InlineError, LoadIn, PageNav, PriorityChip, SearchField, SmoothCards, SmoothShow, ViewToggle,
  type EmptyStateProps,
} from '../../components';
import { FIRST_COL_WIDTH_CLASS, TABLE_FRAME_CLASS, TableSkeleton, TD_CLASS, TD_STICKY_CLASS, TH_CLASS, TH_CORNER_CLASS, TR_CLASS, activateOnKey } from '../../components/dataTable';
import { cn } from '@/lib/utils';
import { useViewSwap } from '../../lib/useViewSwap';
import { DIRECTORY_VIEW_TABS, useDirectoryView } from '../admin/directory/useDirectoryView';
import { useDepartmentsQuery } from '../tickets/hook';
import { CATEGORY_CONFIG, formatShortDate } from './cardFields';
import { PRIORITY_MAP } from './taskDisplay';
import { TaskStatusChip } from './TaskStatusChip';
import type { Task } from '../../api/task';

export interface ShelfAction {
  label: string;
  icon: LucideIcon;
  run: (task: Task) => void;
  /** `main` is the one thing to do here, `danger` cannot be taken back. */
  kind?: 'main' | 'danger';
}

interface TaskShelfProps {
  title: string;
  /** Remembers cards or table for this page. */
  storageKey: string;
  query: { data: Task[] | undefined; isPending: boolean; isError: boolean; refetch: () => unknown };
  errorMessage: string;
  empty: EmptyStateProps;
  /** The day a delegation was put here, with its word: "Saved Nov 20". Newest comes first. */
  dateLabel: string;
  dateOf: (task: Task) => string;
  showStatus?: boolean;
  actions: readonly ShelfAction[];
  onOpen?: (task: Task) => void;
  busyId?: string | null;
  problem?: { id: string; text: string } | null;
}

interface ShelfRow {
  task: Task;
  people: string;
  department: string;
  due: string;
  when: string;
  haystack: string;
}

const PAGE_SIZE = 24;
const COLUMNS = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3' } as const;
const LEAVING = { opacity: 0 };
const QUICK = { duration: 0.16 };

const peopleOf = (task: Task) =>
  [task.assigneePerson, ...(task.additionalAssigneePeople ?? [])]
    .flatMap((p) => (p ? [`${p.firstName} ${p.lastName ?? ''}`.trim()] : []))
    .join(', ');

const Missing = ({ children }: { children: string }) => <span className="text-text-light">{children}</span>;

/** Delegations kept out of the working lists, such as drafts and deleted ones: cards three across, or a table. */
export const TaskShelf = ({
  title, storageKey, query, errorMessage, empty, dateLabel, dateOf, showStatus = false, actions, onOpen, busyId = null, problem = null,
}: TaskShelfProps) => {
  const { data: tasks, isPending, isError, refetch } = query;
  const { data: departments } = useDepartmentsQuery();
  const [view, setView] = useDirectoryView();
  const { stageRef, swapView } = useViewSwap(view, setView);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const needle = useDeferredValue(search).trim().toLowerCase();

  const rows = useMemo<ShelfRow[]>(() => {
    const departmentNames = new Map((departments ?? []).map((d) => [d.id, d.name]));
    return [...(tasks ?? [])]
      .sort((a, b) => dateOf(b).localeCompare(dateOf(a)))
      .map((task) => {
        const people = peopleOf(task);
        const department = (task.departmentId && departmentNames.get(task.departmentId)) || '';
        return {
          task,
          people,
          department,
          due: task.dueDate ? formatShortDate(task.dueDate) : '',
          when: `${dateLabel} ${formatShortDate(dateOf(task))}`,
          haystack: `${task.title} ${people} ${department}`.toLowerCase(),
        };
      });
  }, [tasks, departments, dateLabel, dateOf]);

  const found = useMemo(() => (needle ? rows.filter((row) => row.haystack.includes(needle)) : rows), [rows, needle]);
  const totalPages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  const shownPage = Math.min(page, totalPages);
  const shown = found.slice((shownPage - 1) * PAGE_SIZE, shownPage * PAGE_SIZE);
  const listKey = `${needle}:${shownPage}`;
  const count = `${found.length} ${found.length === 1 ? 'delegation' : 'delegations'}`;

  const chips = (task: Task) => (
    <>
      {showStatus && <TaskStatusChip status={task.status} declined={!!task.declinedAt} />}
      <PriorityChip meta={PRIORITY_MAP[task.priority]} />
      {task.category !== 'delegation' && <IconChip icon={CATEGORY_CONFIG[task.category].icon} tone={CATEGORY_CONFIG[task.category].solid} label={CATEGORY_CONFIG[task.category].label} />}
    </>
  );

  const renderPhoneActions = (task: Task) => {
    const [first] = actions;
    if (actions.length === 1) return (
      <Button variant="ghost" size="sm" className="min-h-11" aria-label={`${first.label} ${task.title}`} onClick={() => first.run(task)}>
        <first.icon aria-hidden />
        {first.label}
      </Button>
    );
    return (
      <CardMenu
        name={task.title}
        busy={busyId === task.id}
        items={actions.map(({ label, icon, run, kind }) => ({
          label, icon, onClick: () => run(task), ...(kind === 'danger' && { variant: 'destructive' as const, separatorBefore: true }),
        }))}
      />
    );
  };

  const renderCard = ({ task, people, department, due, when }: ShelfRow) => (
    <CompactCard
      busy={busyId === task.id}
      title={onOpen
        ? <button type="button" onClick={() => onOpen(task)} data-view-key={task.id} className={cn(COMPACT_CARD_TITLE, 'text-text')}>{task.title}</button>
        : <span data-view-key={task.id} className={cn(COMPACT_CARD_NAME, 'text-text')}>{task.title}</span>}
      tags={chips(task)}
      phoneLine={[people || department, due && `Due ${due}`, when]}
      menu={<span className="sm:hidden">{renderPhoneActions(task)}</span>}
      nested={(
        <SmoothShow show={problem?.id === task.id}>
          <p role="alert" className="px-3 pb-3 t-meta font-display font-medium text-danger sm:px-4">{problem?.text}</p>
        </SmoothShow>
      )}
      footer={(
        <div className={cn('grid divide-x divide-border', COLUMNS[actions.length as keyof typeof COLUMNS])}>
          {actions.map(({ label, icon: Icon, run, kind }) => (
            <button
              key={label}
              type="button"
              aria-label={`${label} ${task.title}`}
              onClick={() => run(task)}
              className={cn(
                COMPACT_CARD_ACTION,
                kind === 'main' && 'text-primary-700 hover:text-primary-700 dark:text-primary-300 dark:hover:text-primary-300 [&_svg]:text-current',
                kind === 'danger' && 'hover:bg-danger/10 hover:text-danger',
              )}
            >
              <Icon aria-hidden />
              {label}
            </button>
          ))}
        </div>
      )}
    >
      <CardFacts>
        <CardFact icon={Users} name="People" quiet={!people} title={people || undefined}>{people || 'Nobody yet'}</CardFact>
        <CardFact icon={Building2} name="Department" quiet={!department} title={department || undefined}>{department || 'No department'}</CardFact>
        <CardFact icon={CalendarDays} name="Due" quiet={!due}>{due ? `Due ${due}` : 'No due date'}</CardFact>
        <CardFact icon={Clock3} name={dateLabel}>{when}</CardFact>
      </CardFacts>
    </CompactCard>
  );

  const renderTable = () => (
    <div data-view-part="frame" className={TABLE_FRAME_CLASS}>
      <table className="w-full min-w-[54rem] border-collapse">
        <caption className="sr-only">{title}</caption>
        <thead>
          <tr>
            <th scope="col" className={cn(TH_CLASS, TH_CORNER_CLASS)}>Delegation</th>
            <th scope="col" className={TH_CLASS}>{showStatus ? 'Status' : 'Priority'}</th>
            <th scope="col" className={TH_CLASS}>People</th>
            <th scope="col" className={TH_CLASS}>Department</th>
            <th scope="col" className={TH_CLASS}>Due</th>
            <th scope="col" className={TH_CLASS}>{dateLabel}</th>
            <th scope="col" className={TH_CLASS}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody key={listKey}>
          <AnimatePresence initial={false}>
            {shown.map(({ task, people, department, due }) => (
              <m.tr
                key={task.id}
                exit={LEAVING}
                transition={QUICK}
                className={cn(TR_CLASS, !onOpen && 'cursor-default', busyId === task.id && 'pointer-events-none opacity-60')}
                {...(onOpen && { tabIndex: 0, onClick: () => onOpen(task), onKeyDown: activateOnKey(() => onOpen(task)) })}
              >
                <td className={cn(TD_CLASS, TD_STICKY_CLASS, FIRST_COL_WIDTH_CLASS)}>
                  <span data-view-key={task.id} title={task.title} className="line-clamp-2 break-words t-card font-display font-semibold leading-snug text-text">{task.title}</span>
                  {problem?.id === task.id && <p role="alert" className="t-meta font-display font-medium text-danger">{problem.text}</p>}
                </td>
                <td className={TD_CLASS}><span className="flex items-center gap-1.5">{chips(task)}</span></td>
                <td className={cn(TD_CLASS, 'max-w-52')}><span title={people} className="line-clamp-2">{people || <Missing>Nobody yet</Missing>}</span></td>
                <td className={TD_CLASS}>{department || <Missing>None</Missing>}</td>
                <td className={cn(TD_CLASS, 'whitespace-nowrap tabular-nums')}>{due || <Missing>None</Missing>}</td>
                <td className={cn(TD_CLASS, 'whitespace-nowrap tabular-nums')}>{formatShortDate(dateOf(task))}</td>
                <td className={TD_CLASS} onClick={(e) => e.stopPropagation()}>
                  <div className="flex items-center justify-end gap-1.5">
                    {actions.map(({ label, icon: Icon, run, kind }) => (
                      <Button key={label} variant={kind === 'main' ? 'outline' : 'ghost'} size="sm" aria-label={`${label} ${task.title}`} onClick={() => run(task)}>
                        <Icon aria-hidden />
                        {label}
                      </Button>
                    ))}
                  </div>
                </td>
              </m.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  );

  const renderContent = () => {
    if (isPending) return view === 'table'
      ? <TableSkeleton rows={6} />
      : (
        <div className={COMPACT_GRID}>
          {Array.from({ length: 6 }, (_, i) => <CompactCardSkeleton key={i} score={false} />)}
        </div>
      );
    if (isError) return <InlineError message={errorMessage} onRetry={() => void refetch()} />;
    if (rows.length === 0) return <EmptyState {...empty} />;
    if (found.length === 0) return <EmptyState icon={SearchX} title="No delegations match" description="Try another title, person or department." action={{ label: 'Clear search', onClick: () => setSearch('') }} />;
    if (view === 'table') return renderTable();
    return (
      <LoadIn className={cn(COMPACT_GRID, 'relative')}>
        <SmoothCards key={listKey} items={shown} cardKey={({ task }) => task.id}>{renderCard}</SmoothCards>
      </LoadIn>
    );
  };

  return (
    <div className="mx-auto flex w-full max-w-(--container-width) flex-col gap-3 pt-2.5">
      <h1 className="sr-only">{title}</h1>

      {rows.length > 0 && (
        <div className="flex items-center gap-3">
          <SearchField value={search} onChange={(value) => { setSearch(value); setPage(1); }} label={`Search ${title.toLowerCase()}`} placeholder="Search" />
          <span role="status" className="shrink-0 t-meta font-display font-medium tabular-nums text-text-muted sm:ml-auto">{count}</span>
          <ViewToggle iconOnly tabs={DIRECTORY_VIEW_TABS} value={view} onChange={swapView} storageKey={storageKey} />
        </div>
      )}

      <div ref={stageRef} className="relative">{renderContent()}</div>
      <PageNav page={shownPage} totalPages={totalPages} onPageChange={setPage} className="pt-1" />
    </div>
  );
};
