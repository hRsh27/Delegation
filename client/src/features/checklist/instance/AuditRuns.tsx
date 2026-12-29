import { useState } from 'react';
import { ClipboardCheck, LayoutGrid, Star, Table2 } from 'lucide-react';
import {
  AppliedFilters, Combobox, DateRangePicker, EmptyState, InlineError, LoadIn, PageNav, SearchField, ViewToggle, type AppliedFilter, type ViewTab,
} from '../../../components';
import { ExportMenu } from '../../../components/exportMenu';
import { ChoiceChip, ChoiceWrap, OptionSection, OptionsSheet } from '../../../components/optionsSheet';
import { exportTitle } from '../../../lib/exportTable';
import { useDebouncedValue } from '../../../lib/useDebouncedValue';
import { useViewSwap } from '../../../lib/useViewSwap';
import type { AuditRunsFilter, ChecklistInstanceStatus } from '../../../api/checklistInstances';
import { StatusFigureStats, type StatusFigureItem } from '../../dashboard/StatusFigureStats';
import { useAuditRunsQuery } from '../hook';
import { AuditRunsTable } from './AuditRunsTable';
import { assigneeNames } from './assigneeNames';
import { auditExportRows } from './auditExport';
import { ChecklistInstanceCard } from './ChecklistInstanceCard';
import { HistorySkeleton } from './HistorySkeleton';
import { APPROVAL_CHOICES, MARKS_CHOICES, REPEAT_CHOICES, SORT_CHOICES, STATUS_CHOICES, type AuditHistoryFilters } from './useAuditHistoryFilters';
import type { AuditLookups } from './useAuditLookups';

const PAGE_SIZE = 21;

type View = AuditHistoryFilters['view'];
const VIEW_TABS: ViewTab<View>[] = [
  { key: 'card', label: 'Cards', icon: LayoutGrid },
  { key: 'table', label: 'Table', icon: Table2, mobileHidden: true },
];

type Figure = 'ALL' | Extract<ChecklistInstanceStatus, 'COMPLETED' | 'DUE' | 'OVERDUE'> | 'AVERAGE';
const FIGURES: readonly StatusFigureItem<Figure>[] = [
  { key: 'ALL', kind: 'total', label: 'All audits', short: 'All', help: 'Every audit in these days.' },
  { key: 'COMPLETED', kind: 'completed', label: 'Finished', short: 'Done', help: 'Audits that were filled and sent in.' },
  { key: 'DUE', kind: 'due', label: 'Not finished', short: 'Open', help: 'Audits still inside their time.' },
  { key: 'OVERDUE', kind: 'late', label: 'Overdue', short: 'Late', help: 'Audits that were not sent in on time.' },
  { key: 'AVERAGE', kind: 'total', look: { icon: Star, tone: 'primary' }, label: 'Average marks', short: 'Marks', help: 'The average score of the finished audits.', fixed: true },
];

const labelOf = <V extends string>(choices: readonly { value: V; label: string }[], value: V | undefined) => choices.find((c) => c.value === value)?.label;

/** Every audit and the marks it got, with its filters, figures and download. */
export const AuditRuns = ({ filters, lookups }: { filters: AuditHistoryFilters; lookups: AuditLookups }) => {
  const { range, runs, page, view, patch, setRange, setPage, reset } = filters;
  const { storeNames, peopleNames, departmentNames } = lookups;
  const [search, setSearch] = useState('');
  const q = useDebouncedValue(search, 300).trim() || undefined;
  const [showFilters, setShowFilters] = useState(false);
  const { stageRef, swapView } = useViewSwap(view, (next: View) => patch({ view: next === 'card' ? '' : next }));

  const filter: AuditRunsFilter = { ...runs, q };
  const { data, isPending, isError, isPlaceholderData, refetch } = useAuditRunsQuery({ ...filter, page, limit: PAGE_SIZE });
  const rows = data?.data ?? [];
  const figures = data?.figures;
  const auditOptions = (data?.audits ?? []).map((a) => ({ value: a.id, label: a.name }));

  const pickers = [
    { key: 'audit', label: 'Audit', all: 'All audits', options: auditOptions, value: runs.definitionId, name: labelOf(auditOptions, runs.definitionId) ?? 'One audit' },
    { key: 'person', label: 'Done by', all: 'Anyone', options: lookups.personOptions, value: runs.assigneeId, name: peopleNames.get(runs.assigneeId ?? '') ?? 'One person' },
    { key: 'store', label: 'Store', all: 'All stores', options: lookups.storeOptions, value: runs.storeId, name: storeNames.get(runs.storeId ?? '') ?? 'One store' },
    ...(lookups.departmentOptions
      ? [{ key: 'dept', label: 'Department', all: 'All departments', options: lookups.departmentOptions, value: runs.departmentId, name: departmentNames.get(runs.departmentId ?? '') ?? 'One department' }]
      : []),
  ];
  const chips = [
    { key: 'marks', label: 'Marks', choices: MARKS_CHOICES, value: runs.marks },
    { key: 'approval', label: 'Approval', choices: APPROVAL_CHOICES, value: runs.approval },
    { key: 'repeats', label: 'Repeats', choices: REPEAT_CHOICES, value: runs.recurrence },
  ];

  const applied: AppliedFilter[] = [
    ...pickers.filter((p) => p.value).map((p) => ({ key: p.key, label: p.name, onRemove: () => patch({ [p.key]: '' }) })),
    ...chips.filter((c) => c.value).map((c) => ({ key: c.key, label: labelOf<string>(c.choices, c.value) ?? c.label, onRemove: () => patch({ [c.key]: '' }) })),
  ];
  const narrowed = applied.length > 0 || !!runs.status || !!q;
  const sorted = runs.sort !== 'recent';
  const clearAll = () => { setSearch(''); reset(); };

  const total = data?.meta.total ?? 0;

  return (
    <>
      <StatusFigureStats
        items={FIGURES}
        counts={{ ALL: figures?.total ?? 0, COMPLETED: figures?.finished ?? 0, DUE: figures?.due ?? 0, OVERDUE: figures?.overdue ?? 0, AVERAGE: 0 }}
        display={{ AVERAGE: figures?.averagePct == null ? '-' : `${figures.averagePct}%` }}
        active={(runs.status as Figure | undefined) ?? 'ALL'}
        onToggle={(key) => patch({ status: key === 'ALL' || key === runs.status ? '' : key })}
        isLoading={isPending}
        error={isError && !data}
        onRetry={() => void refetch()}
        label="Audit numbers"
      />

      <div className="flex flex-wrap items-center gap-2">
        <SearchField value={search} onChange={(value) => { setSearch(value); if (page > 1) setPage(1); }} label="Search audits, stores or people" placeholder="Search audit, store or person" className="w-full flex-none sm:w-auto sm:flex-1" />
        <div className="min-w-0 flex-1 sm:w-52 sm:flex-none"><DateRangePicker value={range} onChange={setRange} placeholder="All time" placeholderIsValue /></div>
        <div className="flex shrink-0 items-center gap-2">
          <OptionsSheet
            isOpen={showFilters}
            setIsOpen={setShowFilters}
            activeCount={applied.length}
            subtitle={`${total} ${total === 1 ? 'audit' : 'audits'}`}
            onReset={clearAll}
            canReset={narrowed || sorted}
            triggerLabel="Filter and sort"
            showLabel={`Show ${total} ${total === 1 ? 'audit' : 'audits'}`}
            iconOnly
          >
            <div className="grid gap-4 sm:grid-cols-2 sm:gap-3">
              {pickers.map((p) => (
                <div key={p.key} className="flex min-w-0 flex-col gap-1.5">
                  <span className="t-label">{p.label}</span>
                  <Combobox label={p.label} value={p.value ?? ''} onChange={(value) => patch({ [p.key]: value })} options={p.options} emptyOptionLabel={p.all} placeholder={p.all} />
                </div>
              ))}
            </div>
            {chips.map((c) => (
              <OptionSection key={c.key} label={c.label}>
                <ChoiceWrap>
                  {c.choices.map((o) => (
                    <ChoiceChip key={o.value} active={c.value === o.value} onClick={() => patch({ [c.key]: c.value === o.value ? '' : o.value })}>{o.label}</ChoiceChip>
                  ))}
                </ChoiceWrap>
              </OptionSection>
            ))}
            <OptionSection label="Sort by">
              <ChoiceWrap>
                {SORT_CHOICES.map((o) => (
                  <ChoiceChip key={o.value} active={runs.sort === o.value} onClick={() => patch({ sort: o.value === 'recent' ? '' : o.value })}>{o.label}</ChoiceChip>
                ))}
              </ChoiceWrap>
            </OptionSection>
          </OptionsSheet>
          <ExportMenu
            aria-label="Download audits"
            filename="audit-history"
            sheetName="Audits"
            title={exportTitle({
              what: 'Audit history',
              from: runs.from,
              to: runs.to,
              period: runs.from ? undefined : 'All time',
              filters: {
                ...Object.fromEntries(pickers.map((p) => [p.label, p.value && p.name])),
                ...Object.fromEntries(chips.map((c) => [c.label, labelOf<string>(c.choices, c.value)])),
                Status: labelOf(STATUS_CHOICES, runs.status),
                Search: q,
              },
            })}
            getRows={() => auditExportRows(filter, storeNames, peopleNames)}
            disabled={!total || lookups.pending}
            iconOnly
          />
          <ViewToggle tabs={VIEW_TABS} value={view} onChange={swapView} storageKey="view:audit-history" />
        </div>
      </div>

      <AppliedFilters items={applied} onClearAll={clearAll} />

      <div ref={stageRef} className="relative" aria-busy={isPlaceholderData}>
        {isError && !data ? <InlineError message="Couldn't load the audits." onRetry={() => void refetch()} />
          : isPending ? <HistorySkeleton />
          : rows.length === 0 ? (
            <EmptyState
              icon={ClipboardCheck}
              title={narrowed ? 'No audits match' : 'No audits in these days'}
              description={narrowed ? 'Try clearing a filter or picking more days.' : 'Pick more days to see earlier audits.'}
              action={narrowed ? { label: 'Clear filters', onClick: clearAll } : undefined}
            />
          ) : view === 'table' ? (
            <AuditRunsTable runs={rows} storeNames={storeNames} peopleNames={peopleNames} />
          ) : (
            <LoadIn className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((run) => <ChecklistInstanceCard key={run.id} instance={run} assignees={assigneeNames(run.assigneeIds, peopleNames)} storeName={storeNames.get(run.storeId)} />)}
            </LoadIn>
          )}
      </div>
      <PageNav page={page} totalPages={data?.meta.totalPages ?? 1} onPageChange={setPage} />
    </>
  );
};
