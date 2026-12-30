import { UserSearch } from 'lucide-react';
import { AppliedFilters, Combobox, DateRangePicker, EmptyState, InlineError, LoadIn, PageNav, type AppliedFilter } from '../../../components';
import { useAuditHistoryQuery } from '../hook';
import { AuditRowCard } from './AuditRowCard';
import { HistorySkeleton } from './HistorySkeleton';
import type { AuditHistoryFilters } from './useAuditHistoryFilters';
import type { AuditLookups } from './useAuditLookups';

const PAGE_SIZE = 21;

/** One card per person checked, such as in a uniform audit. */
export const AuditPeopleChecked = ({ filters, lookups }: { filters: AuditHistoryFilters; lookups: AuditLookups }) => {
  const { range, runs, page, patch, setRange, setPage, reset } = filters;
  const { from, to, storeId, assigneeId: personId } = runs;
  const { data, isPending, isError, refetch } = useAuditHistoryQuery({ storeId, personId, from, to }, { page, limit: PAGE_SIZE });
  const rows = data?.data ?? [];

  const applied: AppliedFilter[] = [];
  if (storeId) applied.push({ key: 'store', label: lookups.storeNames.get(storeId) ?? 'One store', onRemove: () => patch({ store: '' }) });
  if (personId) applied.push({ key: 'person', label: lookups.peopleNames.get(personId) ?? 'One person', onRemove: () => patch({ person: '' }) });

  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <div className="min-w-0 max-sm:col-span-2"><DateRangePicker value={range} onChange={setRange} placeholder="All time" placeholderIsValue /></div>
        <Combobox label="Person" value={personId ?? ''} onChange={(person) => patch({ person })} options={lookups.personOptions} emptyOptionLabel="Everyone" placeholder="Everyone" />
        <Combobox label="Store" value={storeId ?? ''} onChange={(store) => patch({ store })} options={lookups.storeOptions} emptyOptionLabel="All stores" placeholder="All stores" />
      </div>
      <AppliedFilters items={applied} onClearAll={reset} />

      {isError && !data ? <InlineError message="Couldn't load the people checked." onRetry={() => void refetch()} />
        : isPending ? <HistorySkeleton />
        : rows.length === 0 ? (
          <EmptyState
            icon={UserSearch}
            title="No one was checked in these days"
            description="People checked in a uniform or team check show up here. Try more days."
            action={applied.length ? { label: 'Clear filters', onClick: reset } : undefined}
          />
        ) : (
          <>
            <LoadIn className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rows.map((row) => <AuditRowCard key={row.id} row={row} />)}
            </LoadIn>
            <PageNav page={page} totalPages={data?.meta.totalPages ?? 1} onPageChange={setPage} />
          </>
        )}
    </>
  );
};
