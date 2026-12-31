import { useMemo } from 'react';
import type { DateRangeValue } from '../../../components';
import type { AuditBoardEntry, AuditRunSort, AuditRunsFilter, ChecklistInstanceStatus, ChecklistVerificationStatus } from '../../../api/checklistInstances';
import type { ChecklistRecurrence } from '../../../api/checklistDefinitions';
import { useIsMobile } from '../../../lib/useMediaQuery';
import { useUrlFilters } from '../../../lib/useUrlFilters';
import { parseDateParam, toDateParam } from '../../admin/analytics/analyticsDisplay';
import { RECURRENCE_LABEL, RECURRENCE_ORDER } from '../recurrenceRegistry';

interface Choice<V extends string> { value: V; label: string }

export const SORT_CHOICES: readonly Choice<AuditRunSort>[] = [
  { value: 'recent', label: 'Newest first' },
  { value: 'low', label: 'Lowest marks' },
  { value: 'high', label: 'Highest marks' },
  { value: 'title', label: 'A to Z' },
];
export const MARKS_CHOICES: readonly Choice<'full' | 'cut'>[] = [
  { value: 'full', label: 'Full marks' },
  { value: 'cut', label: 'Marks cut' },
];
export const APPROVAL_CHOICES: readonly Choice<ChecklistVerificationStatus>[] = [
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'REJECTED', label: 'Sent back' },
];
export const REPEAT_CHOICES: readonly Choice<ChecklistRecurrence>[] = RECURRENCE_ORDER.map((value) => ({ value, label: RECURRENCE_LABEL[value] }));
export const STATUS_CHOICES: readonly Choice<ChecklistInstanceStatus>[] = [
  { value: 'COMPLETED', label: 'Filled' },
  { value: 'DUE', label: 'Still open' },
  { value: 'OVERDUE', label: 'Not filled' },
];

export const TAB_CHOICES: readonly Choice<'audits' | 'dates' | 'people'>[] = [
  { value: 'audits', label: 'By audit' },
  { value: 'dates', label: 'By date' },
  { value: 'people', label: 'People' },
];

const DEFAULTS = {
  tab: '', view: '', dates: '', from: '', to: '', store: '', dept: '', person: '', audit: '',
  repeats: '', marks: '', approval: '', status: '', sort: '', page: '',
};
type Filters = typeof DEFAULTS;

const RESET: Partial<Filters> = { dates: '', from: '', to: '', store: '', dept: '', person: '', audit: '', repeats: '', marks: '', approval: '', status: '', sort: '', page: '' };

export const DEFAULT_DAYS = 30;
export const lastDays = (): DateRangeValue => {
  const now = new Date();
  return {
    from: new Date(now.getFullYear(), now.getMonth(), now.getDate() - (DEFAULT_DAYS - 1)),
    to: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
  };
};

const rangeOf = ({ dates, from, to }: Pick<Filters, 'dates' | 'from' | 'to'>): DateRangeValue => {
  if (dates === 'all') return { from: null, to: null };
  const start = parseDateParam(from);
  const end = parseDateParam(to);
  return start && end && start <= end ? { from: start, to: end } : lastDays();
};

/** The value when it is one of the choices, so a hand-typed address never reaches the server. */
const known = <V extends string>(choices: readonly Choice<V>[], value: string): V | undefined => choices.find((c) => c.value === value)?.value;

/** What the audit history shows, kept in the address so it is still there after opening an audit and coming back. */
export const useAuditHistoryFilters = () => {
  const isPhone = useIsMobile();
  const [values, patchUrl] = useUrlFilters(DEFAULTS);
  const { dates, from, to } = values;
  const range = useMemo(() => rangeOf({ dates, from, to }), [dates, from, to]);
  /** A new filter always starts on the first page. */
  const patch = (next: Partial<Filters>) => patchUrl({ page: '', ...next });

  const runs: AuditRunsFilter = {
    from: range.from ? toDateParam(range.from) : undefined,
    to: range.to ? toDateParam(range.to) : undefined,
    storeId: values.store || undefined,
    departmentId: values.dept || undefined,
    assigneeId: values.person || undefined,
    definitionId: values.audit || undefined,
    recurrence: known(REPEAT_CHOICES, values.repeats),
    marks: known(MARKS_CHOICES, values.marks),
    approval: known(APPROVAL_CHOICES, values.approval),
    status: known(STATUS_CHOICES, values.status),
    sort: known(SORT_CHOICES, values.sort) ?? 'recent',
  };

  return {
    tab: known(TAB_CHOICES, values.tab) ?? 'audits',
    // Columns to read across on a wide screen, one short row each on a phone.
    view: isPhone || values.view === 'card' ? 'card' as const : 'table' as const,
    page: Math.max(1, Number.parseInt(values.page, 10) || 1),
    range,
    runs,
    patch,
    setPage: (page: number) => patchUrl({ page: page > 1 ? String(page) : '' }),
    setRange: (next: DateRangeValue) => patch(next.from && next.to
      ? { dates: '', from: toDateParam(next.from), to: toDateParam(next.to) }
      : { dates: 'all', from: '', to: '' }),
    reset: () => patchUrl(RESET),
    /** The dates of one audit at one store, for the same days and status as here. */
    pathOf: ({ definitionId, storeId }: Pick<AuditBoardEntry, 'definitionId' | 'storeId'>) => {
      const kept = Object.entries({ store: storeId, dates, from, to, status: values.status }).filter(([, value]) => value);
      return `/checklists/audit-history/${definitionId}?${new URLSearchParams(kept)}`;
    },
  };
};

export type AuditHistoryFilters = ReturnType<typeof useAuditHistoryFilters>;
