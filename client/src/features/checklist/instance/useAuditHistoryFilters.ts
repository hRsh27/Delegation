import { useMemo } from 'react';
import type { DateRangeValue } from '../../../components';
import type { AuditRunSort, AuditRunsFilter, ChecklistInstanceStatus, ChecklistVerificationStatus } from '../../../api/checklistInstances';
import type { ChecklistRecurrence } from '../../../api/checklistDefinitions';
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
  { value: 'COMPLETED', label: 'Finished' },
  { value: 'DUE', label: 'Not finished' },
  { value: 'OVERDUE', label: 'Overdue' },
];

const DEFAULTS = {
  tab: '', view: '', dates: '', from: '', to: '', store: '', dept: '', person: '', audit: '',
  repeats: '', marks: '', approval: '', status: '', sort: '', page: '',
};
type Filters = typeof DEFAULTS;

const RESET: Partial<Filters> = { dates: '', from: '', to: '', store: '', dept: '', person: '', audit: '', repeats: '', marks: '', approval: '', status: '', sort: '', page: '' };

const DEFAULT_DAYS = 30;
const lastDays = (): DateRangeValue => {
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
    tab: values.tab === 'people' ? 'people' as const : 'audits' as const,
    view: values.view === 'table' ? 'table' as const : 'card' as const,
    page: Math.max(1, Number.parseInt(values.page, 10) || 1),
    range,
    runs,
    patch,
    setPage: (page: number) => patchUrl({ page: page > 1 ? String(page) : '' }),
    setRange: (next: DateRangeValue) => patch(next.from && next.to
      ? { dates: '', from: toDateParam(next.from), to: toDateParam(next.to) }
      : { dates: 'all', from: '', to: '' }),
    reset: () => patchUrl(RESET),
  };
};

export type AuditHistoryFilters = ReturnType<typeof useAuditHistoryFilters>;
