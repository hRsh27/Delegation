import { CalendarOff, Check, Clock, Minus, X } from 'lucide-react';
import { exportWholePct, type TableRows } from '../../../lib/exportTable';
import type { WeeklyCell, WeeklyCellState, WeeklyReport } from '../../../api/checklistInstances';
import { DRAFT_LOOK } from '../../attention/attentionDisplay';
import type { RingCounts } from '../../attention/rings/ringView';
import { countText } from './fillCount';
import { summarizeRows, type FillSummary } from './fillSummary';
import { sortByScore, type FillSort } from './fillView';

export const STATE: Record<WeeklyCellState, { label: string; tone: string; icon: typeof Check | null }> = {
  done: { label: 'Filled on time', tone: 'text-vivid-green-text', icon: Check },
  late: { label: 'Filled late', tone: 'text-late', icon: Clock },
  missed: { label: 'Not filled', tone: 'text-vivid-red-text', icon: X },
  open: { label: 'In progress', tone: 'text-vivid-pending', icon: null },
  partial: { label: 'Some not filled', tone: 'text-vivid-red-text', icon: Minus },
  holiday: { label: 'Holiday', tone: 'text-text-light', icon: CalendarOff },
  off: { label: 'No run', tone: 'text-text-light', icon: null },
  noExhibition: { label: 'No exhibition', tone: 'text-text-light', icon: null },
  upcoming: { label: 'Not due yet', tone: 'text-text-light', icon: null },
  summary: { label: 'Month total', tone: 'text-text', icon: null },
};

type ReportRow = WeeklyReport['rows'][number];

/** One checklist, within one department when the report is split by department. */
export const checklistKeyOf = (row: Pick<ReportRow, 'departmentId' | 'definitionId'>) => `${row.departmentId ?? ''}|${row.definitionId}`;

const groupRows = (rows: readonly ReportRow[], keyOf: (row: ReportRow) => string): Map<string, ReportRow[]> => {
  const groups = new Map<string, ReportRow[]>();
  for (const row of rows) {
    const list = groups.get(keyOf(row));
    if (list) list.push(row);
    else groups.set(keyOf(row), [row]);
  }
  return groups;
};

export const groupByChecklist = (rows: readonly ReportRow[] | undefined): Map<string, ReportRow[]> => groupRows(rows ?? [], checklistKeyOf);

export interface DepartmentGroup { id: string; name: string; rows: ReportRow[]; total: FillSummary }

/** Runs that belong to no single department sit under the named ones. */
const CATCH_ALL = new Set(['shared', 'no-department']);

/** The checklists of each department, in the order the page sorts by. */
export const groupByDepartment = (rows: readonly ReportRow[], sort: FillSort): DepartmentGroup[] => {
  const groups = [...groupRows(rows, (r) => r.departmentId ?? 'no-department')]
    .map(([id, list]): DepartmentGroup => ({ id, name: list[0]?.departmentName ?? 'No department', rows: list, total: summarizeRows(list) }));
  return sortByScore(groups, (g) => g.total.completion, (g) => g.name, sort).sort((a, b) => Number(CATCH_ALL.has(a.id)) - Number(CATCH_ALL.has(b.id)));
};

/** One day of a whole department: its runs by status. */
export const dayRunsOf = (rows: readonly ReportRow[], date: string): RingCounts => {
  const sum = { filled: 0, missed: 0, pending: 0 };
  for (const row of rows) {
    const cell = row.cells.find((c) => c.date === date);
    if (!cell) continue;
    if (cell.runs) {
      sum.filled += cell.runs.filled;
      sum.missed += cell.runs.missed;
      sum.pending += cell.runs.open;
    } else if (cell.state === 'done' || cell.state === 'late') sum.filled += 1;
    else if (cell.state === 'missed') sum.missed += 1;
    else if (cell.state === 'open') sum.pending += 1;
  }
  return sum;
};

/** The completion of a whole department in one month of a long range. */
export const monthPctOf = (rows: readonly ReportRow[], month: string): number | null => {
  const cells = rows.flatMap((r) => r.cells.filter((c) => c.date === month));
  const due = cells.reduce((n, c) => n + (c.due ?? 0), 0);
  return due > 0 ? ((due - cells.reduce((n, c) => n + (c.missed ?? 0), 0)) / due) * 100 : null;
};

/** Part of the day's runs are filled and the rest can still be: nothing was missed yet. */
export const stillOpen = (cell: Pick<WeeklyCell, 'state' | 'runs'>): boolean => cell.state === 'partial' && !!cell.runs && cell.runs.missed === 0;

/** The day for its ring: its runs when it has several, or how much of its one run is answered. */
export const cellRingOf = ({ state, done, total, runs }: Pick<WeeklyCell, 'state' | 'done' | 'total' | 'runs'>): RingCounts => {
  if (runs) return { filled: runs.filled, missed: runs.missed, pending: runs.open };
  const left = Math.max(total - done, 1);
  if (state === 'missed') return { filled: 0, pending: 0, missed: 1 };
  if (state === 'partial') return { filled: done, pending: 0, missed: left };
  if (state === 'open') return { filled: done, pending: left, missed: 0 };
  return { filled: 1, pending: 0, missed: 0 };
};

/** What a day's cell says. A run with every answer in that nobody submitted is told apart from one left unfilled. */
export const cellLabel = (cell: WeeklyCell): string => {
  if (cell.drafts) return DRAFT_LOOK.label;
  if (stillOpen(cell)) return 'Some still open';
  return cell.state === 'open' && cell.done === 0 ? 'Not started' : STATE[cell.state].label;
};

const cellText = (cell: WeeklyCell): string | number | null => {
  if (cell.state === 'summary') return exportWholePct(cell.completion ?? null);
  const state = cellLabel(cell);
  return cell.total && cell.runId ? `${state} (${cell.done}/${cell.total})` : state;
};

export const fillMatrixRows = (data: WeeklyReport): TableRows => {
  const head = [
    'Checklist', 'Store', ...data.columns.map((c) => (data.kind === 'month' ? c.label : c.key)),
    'Questions done', 'Questions due', 'Questions done %',
    'Met deadline (days)', 'Met deadline %',
    'Answers right (good/checked)', 'Compliance %',
    'Checklists filled %', 'Still open',
  ];
  const body = data.rows.map((r) => [
    r.name,
    r.storeName,
    ...r.cells.map(cellText),
    r.questionsDone ?? null,
    r.questionsDue ?? null,
    exportWholePct(r.questionsPct),
    countText(r.onTime, r.due),
    exportWholePct(r.rate),
    countText(r.answersGood, r.answersChecked),
    exportWholePct(r.compliance),
    exportWholePct(r.completion),
    r.open ?? 0,
  ]);
  return [head, ...body];
};

