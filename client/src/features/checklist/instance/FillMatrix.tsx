import { Fragment, memo, useCallback, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronRight, Minus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PANEL_CLASS } from '../../../components';
import { Popover, PopoverContent, PopoverTrigger } from '../../../components/ui/popover';
import { formatWholePct } from '../../../lib/percent';
import type { WeeklyCell, WeeklyCellState, WeeklyReport } from '../../../api/checklistInstances';
import { STATE, cellLabel, cellRingOf, checklistKeyOf, dayRunsOf, groupByChecklist, monthPctOf, stillOpen, type DepartmentGroup } from './fillMatrixState';
import { useScrollToToday } from '../../../lib/useScrollToToday';
import { RECURRENCE_LABEL, splitRunTitle } from '../checklistDisplay';
import { DRAFT_LOOK } from '../../attention/attentionDisplay';
import { ChecklistDayPopup } from '../../attention/dayPopup/ChecklistDayPopup';
import { DAY_CELL_ATTR, stepDay } from '../../attention/dayPopup/dayCell';
import { useDayPopup } from '../../attention/dayPopup/useDayPopup';
import { DayRing } from '../../attention/rings/DayRing';
import type { RingCounts } from '../../attention/rings/ringView';
import { FillCountCell } from './FillCountCell';
import { COMPLIANCE_HELP, COUNT_CELL_CLASS, COUNT_HEAD_CLASS, fillTone, formatCount } from './fillCount';

type WeeklyReportRow = WeeklyReport['rows'][number];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const SHORT_DATE = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });

const shortDate = (date: string) => SHORT_DATE.format(new Date(`${date}T00:00:00Z`));

type MarkedCell = Pick<WeeklyCell, 'state' | 'done' | 'total' | 'runs' | 'drafts'>;

/** A day as a ring, the same as in By person. */
const StateMark = ({ cell, small = false }: { cell: MarkedCell; small?: boolean }) => {
  const { state } = cell;
  const look = cell.drafts ? DRAFT_LOOK : { glyph: STATE[state].icon, tone: STATE[state].tone };
  const Icon = look.glyph;
  if (state === 'holiday') {
    return <span className={cn('flex shrink-0 items-center justify-center', small ? 'size-4' : 'size-6 sm:size-7', look.tone)} aria-hidden="true">{Icon && <Icon size={small ? 12 : 16} />}</span>;
  }
  return <DayRing ring={cellRingOf(cell)} icon={stillOpen(cell) ? null : Icon} iconClassName={look.tone} started={cell.done > 0} small={small} />;
};

const LEGEND_CELL = { done: 0, total: 1 };

const CELL_BOX = 'inline-flex items-center justify-center size-11 sm:size-10';

// The two totals stay in sight at the right edge while a long month scrolls under them.
const PIN_COMPLETION = 'sm:sticky sm:right-28 sm:border-l sm:border-border/60';
const PIN_COMPLIANCE = 'sticky right-0';
const PINNED_CELL = 'bg-surface transition-colors duration-150 group-hover:bg-surface-hover';

const DUE_STATES: ReadonlySet<WeeklyCellState> = new Set<WeeklyCellState>(['done', 'late', 'missed', 'open', 'partial']);

const rowKeyOf = (row: WeeklyReportRow) => `${checklistKeyOf(row)}|${row.storeId}|${row.scopeKey}`;
const hasRuns = (cell: WeeklyCell) => !!cell.runId || DUE_STATES.has(cell.state);

type OpenDay = (row: string, date: string, el: HTMLElement) => void;

const FillCell = memo(({ cell, name, rowKey, selected, onOpen }: { cell: WeeklyCell; name: string; rowKey: string; selected: boolean; onOpen: OpenDay }) => {
  const stateLabel = cellLabel(cell);
  const label = `${name}, ${shortDate(cell.date)}: ${stateLabel}${cell.total ? `, ${cell.done} of ${cell.total} done` : ''}${cell.compliance !== null ? `, compliance ${formatWholePct(cell.compliance)}` : ''}`;

  if (cell.state === 'summary') {
    const due = cell.due ?? 0;
    const questions = cell.questionsDue ? `, ${formatCount(cell.questionsDone ?? 0)} of ${formatCount(cell.questionsDue)} questions done` : '';
    const detail = due === 0 && !cell.open
      ? 'Nothing was due'
      : `${due} due: ${cell.onTime ?? 0} on time, ${cell.late ?? 0} late, ${cell.missed ?? 0} not filled${cell.open ? `, ${cell.open} still open (not counted yet)` : ''}${questions}${cell.compliance !== null ? `, compliance ${formatWholePct(cell.compliance)}` : ''}`;
    const monthName = new Date(`${cell.date}-01T00:00:00Z`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    return (
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            title={`${name}, ${monthName}: ${detail}`}
            aria-label={`${name}, ${monthName}: ${detail}`}
            className={cn(CELL_BOX, 'w-14 sm:w-14 rounded-lg cursor-pointer hover:bg-surface-hover transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40')}
          >
            {cell.completion == null
              ? <Minus size={14} className="text-text-light" aria-hidden />
              : <span className={cn('t-card font-display font-bold tabular-nums', fillTone(cell.completion).text)}>{formatWholePct(cell.completion)}</span>}
          </button>
        </PopoverTrigger>
        <PopoverContent className="flex w-64 flex-col gap-2 p-3">
          <div className="flex flex-col">
            <p className="t-card font-display font-bold text-text">{name}</p>
            <p className="t-meta font-display font-medium text-text-muted">{monthName}</p>
          </div>
          <p className="t-meta font-display text-text-secondary">{detail}</p>
        </PopoverContent>
      </Popover>
    );
  }

  if (!hasRuns(cell)) {
    return (
      <span role="img" className={cn(CELL_BOX, 'text-text-light')} title={`${shortDate(cell.date)}: ${stateLabel}`} aria-label={label}>
        {cell.state === 'holiday' ? <StateMark cell={cell} /> : <Minus size={14} aria-hidden />}
      </span>
    );
  }
  return (
    <button
      type="button"
      {...{ [DAY_CELL_ATTR]: `${rowKey}|${cell.date}` }}
      aria-haspopup="dialog"
      aria-expanded={selected}
      title={label}
      aria-label={`${label}. Show the answers`}
      onClick={(e) => onOpen(rowKey, cell.date, e.currentTarget)}
      className={cn(CELL_BOX, 'cursor-pointer rounded-lg outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40', selected && 'bg-primary-500/15 ring-2 ring-inset ring-primary-500/50')}
    >
      <StateMark cell={cell} />
    </button>
  );
});
FillCell.displayName = 'FillCell';

const openNote = (open: number) => (open ? `${open} open` : undefined);

/** The rows in sight when the grid opens. Only they fade in. */
const ROWS_IN = 14;

interface MatrixRowProps {
  index?: number;
  row: WeeklyReportRow;
  isShown: (date: string) => boolean;
  today: string;
  expandable?: boolean;
  expanded?: boolean;
  onToggle?: (checklist: string) => void;
  nested?: boolean;
  /** Sits under its department. */
  grouped?: boolean;
  /** Another row opens, so this one keeps the same space at its start and the names line up. Phones put the arrow after the name. */
  indent?: boolean;
  /** The day of this row whose popup is open. */
  openDate?: string;
  onOpen: OpenDay;
}

const MatrixRow = memo(({ index = 0, row, isShown, today, expandable = false, expanded = false, onToggle, nested = false, grouped = false, indent = false, openDate, onOpen }: MatrixRowProps) => {
  // Most are daily, so only the others say how often they repeat.
  const repeat = !nested && row.recurrence && row.recurrence !== 'DAILY' ? RECURRENCE_LABEL[row.recurrence] : null;
  return (
  <tr style={index < ROWS_IN ? ({ '--row': index } as CSSProperties) : undefined} className={cn(index < ROWS_IN && 'row-in', 'group border-b border-border/60 transition-colors duration-150 last:border-0 hover:bg-surface-hover/40', nested && 'bg-surface-hover/30')}>
    <th scope="row" className={cn('sticky left-0 z-10 bg-surface py-2.5 pr-3 font-normal transition-colors duration-150 group-hover:bg-surface-hover sm:pr-4', nested ? 'bg-linear-to-r from-surface-hover/30 to-surface-hover/30 pl-9 sm:pl-12' : grouped ? 'pl-7 sm:pl-8' : 'pl-3 sm:pl-4')}>
      <span className="flex items-center gap-1">
        {expandable && (
          <button
            type="button"
            onClick={() => onToggle?.(checklistKeyOf(row))}
            aria-expanded={expanded}
            aria-label={`${expanded ? 'Hide' : 'Show'} the people on ${row.name}`}
            className="inline-flex size-11 shrink-0 max-sm:order-last cursor-pointer items-center justify-center rounded-lg text-text-muted outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 sm:size-8"
          >
            <ChevronRight className={cn('size-4 transition-transform duration-200', expanded && 'rotate-90')} aria-hidden />
          </button>
        )}
        {!expandable && indent && <span className="hidden size-8 shrink-0 sm:block" aria-hidden />}
        <span className="flex flex-col">
          <span className={cn('block w-28 sm:w-56 xl:w-80 font-display font-semibold text-text leading-snug line-clamp-2 break-words', nested ? 't-meta' : 't-card')}>{nested ? splitRunTitle(row.name).place ?? row.name : row.name}</span>
          <span className={cn('line-clamp-1 t-meta text-text-muted', !repeat && 'max-sm:hidden')}>
            {repeat && <span className="font-medium text-text-secondary">{repeat}</span>}
            <span className="max-sm:hidden">{repeat && row.storeName ? ', ' : ''}{row.storeName}</span>
          </span>
        </span>
      </span>
    </th>
    {row.cells.filter((cell) => isShown(cell.date)).map(cell => (
      <td key={cell.date} className={cn('px-1 py-1 text-center align-middle', cell.date === today && 'bg-primary-500/10')}><FillCell cell={cell} name={row.name} rowKey={rowKeyOf(row)} selected={openDate === cell.date} onOpen={onOpen} /></td>
    ))}
    <td className={cn(COUNT_CELL_CLASS, PINNED_CELL, PIN_COMPLETION)}>
      <FillCountCell done={row.completed} due={row.due} pct={row.completion} note={openNote(row.open)} />
    </td>
    <td className={cn(COUNT_CELL_CLASS, PINNED_CELL, PIN_COMPLIANCE, 'hidden border-l border-border/60 sm:table-cell')}>
      <FillCountCell done={row.answersGood} due={row.answersChecked} pct={row.compliance} emptyTitle="No answers were checked in this period" />
    </td>
  </tr>
  );
});
MatrixRow.displayName = 'MatrixRow';

interface FillMatrixProps {
  data: WeeklyReport;
  today: string;
  label: string;
  framed?: boolean;
  people?: readonly WeeklyReportRow[];
  /** The rows by department. Each department folds under its own line. */
  groups?: readonly DepartmentGroup[];
  /** Every department starts open, for a list that was searched or filtered. */
  unfold?: boolean;
}

interface DepartmentRowProps {
  group: DepartmentGroup;
  columns: readonly string[];
  isMonthView: boolean;
  today: string;
  open: boolean;
  onToggle: (id: string) => void;
}

const ringWords = ({ filled, missed, pending }: RingCounts) => `${filled} filled, ${missed} missed, ${pending} still open`;

/** One department: its days and totals over all its checklists, which open under it. */
const DepartmentRow = memo(({ group, columns, isMonthView, today, open, onToggle }: DepartmentRowProps) => {
  const { rows, total } = group;
  return (
    <tr className="group border-b border-border/60 transition-colors duration-150 last:border-0 hover:bg-surface-hover/40">
      <th scope="row" className="sticky left-0 z-10 bg-surface p-0 font-normal transition-colors duration-150 group-hover:bg-surface-hover">
        <button
          type="button"
          onClick={() => onToggle(group.id)}
          aria-expanded={open}
          className="flex min-h-14 w-full cursor-pointer items-center gap-2 px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 sm:px-4"
        >
          <ChevronRight className={cn('size-4 shrink-0 text-text-muted transition-transform duration-150', open && 'rotate-90')} aria-hidden="true" />
          <span className="flex w-28 flex-col sm:w-56 xl:w-80">
            <span className="line-clamp-2 break-words leading-snug t-card font-display font-bold text-text">{group.name}</span>
            <span className="t-meta text-text-muted">{rows.length === 1 ? '1 checklist' : `${rows.length} checklists`}</span>
          </span>
        </button>
      </th>
      {columns.map((key) => {
        const ring = dayRunsOf(rows, key);
        const pct = isMonthView ? monthPctOf(rows, key) : null;
        const isEmpty = isMonthView ? pct === null : ring.filled + ring.missed + ring.pending === 0;
        const words = isEmpty ? 'Nothing due' : isMonthView ? `${formatWholePct(pct)} filled` : ringWords(ring);
        return (
          <td key={key} className={cn('px-1 py-1 text-center align-middle', key === today && 'bg-primary-500/10')}>
            <span role="img" aria-label={`${group.name}: ${words}`} title={words} className={cn(CELL_BOX, 'text-text-light')}>
              {isEmpty || (isMonthView && pct === null)
                ? <Minus size={14} aria-hidden="true" />
                : pct !== null
                  ? <span className={cn('t-card font-display font-bold tabular-nums', fillTone(pct).text)}>{formatWholePct(pct)}</span>
                  : <DayRing ring={ring} icon={ring.missed > 0 ? (ring.filled > 0 ? Minus : X) : ring.pending > 0 ? null : Check} iconClassName={ring.missed > 0 ? 'text-vivid-red-text' : 'text-vivid-green-text'} started={ring.filled > 0} />}
            </span>
          </td>
        );
      })}
      <td className={cn(COUNT_CELL_CLASS, PINNED_CELL, PIN_COMPLETION)}>
        <FillCountCell done={total.completed} due={total.due} pct={total.completion} note={openNote(total.open)} />
      </td>
      <td className={cn(COUNT_CELL_CLASS, PINNED_CELL, PIN_COMPLIANCE, 'hidden border-l border-border/60 sm:table-cell')}>
        <FillCountCell done={rows.reduce((n, r) => n + (r.answersGood ?? 0), 0)} due={rows.reduce((n, r) => n + (r.answersChecked ?? 0), 0)} pct={total.compliance} emptyTitle="No answers were checked in this period" />
      </td>
    </tr>
  );
});
DepartmentRow.displayName = 'DepartmentRow';

export const FillMatrix = ({ data, today, label, framed = true, people, groups, unfold = false }: FillMatrixProps) => {
  const isMonthView = data.kind === 'month';
  // A month stops at today: the days after it hold nothing to read. A week keeps its seven columns.
  const showsAll = isMonthView || data.columns.length <= 7;
  const isShown = useCallback((key: string) => showsAll || key <= today, [showsAll, today]);
  const peopleByChecklist = useMemo(() => groupByChecklist(people), [people]);
  const anyExpandable = data.rows.some((row) => (peopleByChecklist.get(checklistKeyOf(row))?.length ?? 0) > 1);
  const scrollerRef = useRef<HTMLDivElement>(null);
  // The first column widens once the people behind the rows arrive, which moves today along with it.
  useScrollToToday(scrollerRef, `${data.from}|${data.to}|${today}|${anyExpandable}`);
  const { selection, open, close, moveTo, openDateIn } = useDayPopup(scrollerRef);
  const openDateOf = (row: WeeklyReportRow) => openDateIn(rowKeyOf(row));
  const picked = selection && [...data.rows, ...(people ?? [])].find((row) => rowKeyOf(row) === selection.row);
  const pickedCell = picked?.cells.find((c) => c.date === selection?.date);
  const pickedRunIds = useMemo(() => {
    const kids = picked && data.rows.includes(picked) ? peopleByChecklist.get(checklistKeyOf(picked)) : undefined;
    return new Set((kids ?? []).flatMap((kid) => kid.cells.find((c) => c.date === selection?.date)?.runId ?? []));
  }, [picked, data.rows, peopleByChecklist, selection?.date]);
  const dayBeside = (dir: -1 | 1) => (picked && selection ? stepDay(picked.cells, selection.date, dir, (c) => hasRuns(c) && isShown(c.date)) : undefined);
  const prevDay = dayBeside(-1);
  const nextDay = dayBeside(1);
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());
  const toggle = useCallback((id: string) => setExpandedIds((prev) => {
    const next = new Set(prev);
    if (!next.delete(id)) next.add(id);
    return next;
  }), []);
  // One department needs no opening. More start folded, and a search or filter opens them all; a press turns one over.
  const startOpen = unfold || (groups?.length ?? 0) <= 1;
  const [turned, setTurned] = useState<{ startOpen: boolean; ids: ReadonlySet<string> }>({ startOpen, ids: new Set() });
  if (turned.startOpen !== startOpen) setTurned({ startOpen, ids: new Set() });
  const toggleDepartment = useCallback((id: string) => setTurned((was) => {
    const ids = new Set(was.ids);
    if (!ids.delete(id)) ids.add(id);
    return { ...was, ids };
  }), []);
  const shownColumns = useMemo(() => data.columns.filter((c) => isShown(c.key)).map((c) => c.key), [data.columns, isShown]);
  const checklistRows = (rows: readonly WeeklyReportRow[]) => rows.flatMap((row, index) => {
    const kids = peopleByChecklist.get(checklistKeyOf(row));
    const expandable = !!kids && kids.length > 1;
    const expanded = expandable && expandedIds.has(checklistKeyOf(row));
    return [
      <MatrixRow key={rowKeyOf(row)} index={index} row={row} isShown={isShown} today={today} grouped={!!groups} indent={anyExpandable} expandable={expandable} expanded={expanded} onToggle={toggle} openDate={openDateOf(row)} onOpen={open} />,
      ...(kids && expanded ? kids.map((kid) => <MatrixRow key={rowKeyOf(kid)} row={kid} isShown={isShown} today={today} nested openDate={openDateOf(kid)} onOpen={open} />) : []),
    ];
  });
  return (
    <>
      <div ref={scrollerRef} role="region" aria-label="Fill matrix, scrolls sideways" tabIndex={0} className={cn(framed ? PANEL_CLASS : 'rounded-lg border border-border/40', 'relative max-h-[min(72svh,56rem)] scroll-pl-40 scroll-pr-4 scroll-pt-16 overflow-auto sm:scroll-pl-80 sm:scroll-pr-56 overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40')}>
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Checklist fill status, {label}</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 top-0 z-30 border-b border-border bg-surface px-3 sm:px-4 py-2.5 t-meta font-display font-semibold text-text-secondary">Checklist</th>
              {data.columns.filter((col) => isShown(col.key)).map((col) => (
                <th key={col.key} scope="col" data-today={col.key === today} className={cn('sticky top-0 z-20 border-b border-border bg-surface px-1 py-2 text-center', isMonthView ? 'w-16 min-w-16' : 'w-12 min-w-12', col.key === today && 'bg-[color-mix(in_oklab,var(--color-primary-500)_10%,var(--color-surface))]')} title={data.holidays[col.key]}>
                  {isMonthView ? (
                    <span className="t-meta font-display font-medium text-text-muted">{col.label}</span>
                  ) : (
                    <span className={cn('flex flex-col items-center t-meta font-display leading-tight', col.key === today ? 'font-bold text-primary-700 dark:text-primary-300' : 'text-text-muted font-medium')}>
                      {WEEKDAYS[new Date(`${col.key}T00:00:00Z`).getUTCDay()]}
                      <span className="tabular-nums t-card">{col.key.slice(8)}</span>
                      {data.holidays[col.key] && data.columns.length <= 7 && <span className="t-meta text-text-light">Holiday</span>}
                    </span>
                  )}
                </th>
              ))}
              <th scope="col" data-pinned className={cn(COUNT_HEAD_CLASS, 'sticky top-0 z-20 border-b border-border bg-surface sm:right-28 sm:z-30 sm:border-l')} title="Checklists filled out of checklists due">Completion</th>
              <th scope="col" data-pinned className={cn(COUNT_HEAD_CLASS, 'sticky right-0 top-0 z-30 hidden border-l border-b border-border bg-surface sm:table-cell')} title={COMPLIANCE_HELP}>Compliance</th>
            </tr>
          </thead>
          <tbody>
            {groups
              ? groups.map((group) => {
                const isOpen = startOpen !== turned.ids.has(group.id);
                return (
                  <Fragment key={group.id}>
                    <DepartmentRow group={group} columns={shownColumns} isMonthView={isMonthView} today={today} open={isOpen} onToggle={toggleDepartment} />
                    {isOpen && checklistRows(group.rows)}
                  </Fragment>
                );
              })
              : checklistRows(data.rows)}
          </tbody>
        </table>
      </div>

      <FillLegend data={data} />

      {picked && pickedCell && (
        <ChecklistDayPopup place={selection} row={picked} cell={pickedCell} today={today} runIds={pickedRunIds} prevDay={prevDay} nextDay={nextDay} onPrev={moveTo(prevDay)} onNext={moveTo(nextDay)} onClose={close} />
      )}
    </>
  );
};

const FillLegend = ({ data }: { data: WeeklyReport }) => {
  const isMonthView = data.kind === 'month';
  const holidayDays = Object.keys(data.holidays).sort();
  const hasPartial = data.rows.some((r) => r.cells.some((c) => c.state === 'partial' && !stillOpen(c)));
  return (
    <>
      {holidayDays.length > 0 && (
        <p className="t-meta font-display text-text-muted">
          Holiday: {holidayDays.map((d) => `${shortDate(d)}, ${data.holidays[d]}`).join('; ')}
        </p>
      )}

      {isMonthView ? (
        <p className="t-meta font-display text-text-muted">Each month shows the share of its due runs that got filled. Tap a month for the split.</p>
      ) : (
        <ul className="flex flex-wrap gap-x-4 gap-y-2 t-meta text-text-muted font-display" aria-label="Legend">
          {(['done', 'late', 'missed', ...(hasPartial ? ['partial' as const] : []), 'open', 'holiday'] as WeeklyCellState[]).map((k) => {
            return (
              <li key={k} className="inline-flex items-center gap-1.5">
                <StateMark cell={k === 'partial' ? { state: k, done: 1, total: 2 } : { ...LEGEND_CELL, state: k }} small />
                {STATE[k].label}
              </li>
            );
          })}
          <li className="inline-flex items-center gap-1.5">
            <StateMark cell={{ ...LEGEND_CELL, state: 'missed', drafts: 1 }} small />
            {DRAFT_LOOK.label}
          </li>
        </ul>
      )}
    </>
  );
};
