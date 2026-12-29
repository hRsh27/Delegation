import type { ReactNode } from 'react';
import { AlarmClockOff, Check, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { COMPACT_GRID, CompactCardSkeleton, IconChip, InlineError, LoadIn } from '../../../components';
import { TableSkeleton } from '../../../components/dataTable';
import type { AuditBoardEntry, AuditCounts, AuditRunsFilter } from '../../../api/checklistInstances';
import { complianceToneClass } from '../checklistDisplay';
import { useAuditBoardQuery } from '../hook';
import { entryKey } from '../storeBoard/groupStores';
import { StoreBoardCard } from '../storeBoard/StoreBoardCard';
import { StoreBoardTable, type BoardColumn } from '../storeBoard/StoreBoardTable';
import { StoreGroupCard } from '../storeBoard/StoreGroupCard';
import { auditGroups, auditLine } from './auditGroups';
import type { AuditHistoryFilters } from './useAuditHistoryFilters';

const COLUMNS: readonly BoardColumn<AuditCounts>[] = [
  { label: 'Filled', value: (c) => c.filled, tone: () => 'text-success' },
  { label: 'Not filled', value: (c) => c.missed, tone: () => 'text-danger' },
  { label: 'Still open', value: (c) => c.open, tone: () => 'text-text' },
  { label: 'Total', value: (c) => c.total, tone: () => 'text-text' },
  { label: 'Score', value: (c) => c.averagePct, tone: complianceToneClass, unit: '%' },
];

const FilledChip = ({ counts: { missed, open } }: { counts: AuditCounts }) => {
  if (missed > 0) return <IconChip icon={AlarmClockOff} tone="bg-alert" label={`${missed} not filled`} />;
  if (open > 0) return <IconChip icon={Clock} tone="bg-solid-muted" label={`${open} open`} />;
  return <IconChip icon={Check} tone="bg-success-strong" label="All filled" />;
};

interface AuditBoardProps {
  filter: AuditRunsFilter;
  view: AuditHistoryFilters['view'];
  pathOf: (entry: AuditBoardEntry) => string;
  /** Shown when nothing matches. */
  empty: ReactNode;
}

/** One card or row per audit, with its stores nested inside. Opening one shows it date by date. */
export const AuditBoard = ({ filter, view, pathOf, empty }: AuditBoardProps) => {
  const { data, isPending, isError, refetch } = useAuditBoardQuery(filter);
  if (isPending && view === 'table') return <TableSkeleton label="Loading audits" />;
  if (isPending) {
    return (
      <div className={COMPACT_GRID} role="status" aria-label="Loading audits">
        {Array.from({ length: 6 }, (_, i) => <CompactCardSkeleton key={i} footer={false} facts={0} />)}
      </div>
    );
  }
  if (isError && !data) return <InlineError message="Couldn't load the audits." onRetry={() => void refetch()} />;

  const groups = auditGroups(data ?? [], filter.sort);
  if (!groups.length) return empty;
  if (view === 'table') return <StoreBoardTable caption="Audits by store" heading="Audit" groups={groups} columns={COLUMNS} pathOf={pathOf} />;
  const nested = groups.some((group) => group.stores.length > 1);
  return (
    <LoadIn className={cn(COMPACT_GRID, nested && 'items-start')}>
      {groups.map((group) => {
        const { key, name, stores } = group;
        return stores.length > 1 ? (
          <StoreGroupCard
            key={key}
            name={name}
            line={auditLine(group)}
            chip={<FilledChip counts={group} />}
            stores={stores.map((entry) => ({ key: entryKey(entry), storeName: entry.storeName, to: pathOf(entry), line: auditLine(entry), chip: <FilledChip counts={entry} /> }))}
          />
        ) : (
          <StoreBoardCard
            key={key}
            name={name}
            storeName={stores[0].storeName}
            to={pathOf(stores[0])}
            line={auditLine(group)}
            chip={<FilledChip counts={group} />}
            figures={[
              { label: 'Total', value: group.total },
              { label: 'Filled', value: group.filled, tone: 'text-success' },
              { label: 'Score', value: group.averagePct === null ? '–' : `${group.averagePct}%`, tone: group.averagePct === null ? 'text-text-light' : complianceToneClass(group.averagePct) },
            ]}
          />
        );
      })}
    </LoadIn>
  );
};
