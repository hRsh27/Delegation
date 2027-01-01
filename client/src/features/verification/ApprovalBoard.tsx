import { useMemo } from 'react';
import { CheckCircle2, SearchX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CompactCardSkeleton, COMPACT_GRID, EmptyState, InlineError } from '../../components';
import { TableSkeleton } from '../../components/dataTable';
import type { ApprovalBoardEntry, ApprovalCounts } from '../../api/checklistInstances';
import { formatDateTime } from '../checklist/checklistDisplay';
import { entryKey } from '../checklist/storeBoard/groupStores';
import { StoreBoardCard } from '../checklist/storeBoard/StoreBoardCard';
import { StoreBoardTable, type BoardColumn } from '../checklist/storeBoard/StoreBoardTable';
import { StoreGroupCard } from '../checklist/storeBoard/StoreGroupCard';
import { boardGroups, responsesPath } from './approvalBoard';
import type { ApprovalLayout } from './approvalLayout';
import { PendingChip } from './PendingChip';
import { RangeFooter } from './RangeFooter';
import { useApprovalBoardQuery, useApprovalRange } from './useApprovalBoard';

const SKELETON_CARDS = 6;

type Figures = ApprovalCounts & Pick<ApprovalBoardEntry, 'lastSentAt'>;

const COLUMNS: readonly BoardColumn<Figures>[] = [
  { label: 'Pending', value: (c) => c.pending, tone: () => 'text-gold-deep dark:text-gold' },
  { label: 'Approved', value: (c) => c.approved, tone: () => 'text-success' },
  { label: 'Sent back', value: (c) => c.sentBack, tone: () => 'text-danger' },
  { label: 'Total', value: (c) => c.total, tone: () => 'text-text' },
];

/** Shown only when something does wait for someone else. */
const COLUMNS_WITH_OTHERS: typeof COLUMNS = [COLUMNS[0], { label: 'With others', value: (c) => c.withOthers, tone: () => 'text-text' }, ...COLUMNS.slice(1)];

const SENT_COLUMN = { label: 'Last sent', value: ({ lastSentAt }: Pick<Figures, 'lastSentAt'>) => (lastSentAt ? formatDateTime(lastSentAt) : null) };

const sentText = ({ lastSentAt }: Pick<Figures, 'lastSentAt'>) => lastSentAt && `Sent ${formatDateTime(lastSentAt)}`;

const progressLine = ({ approved, total, pending, withOthers, sentBack, lastSentAt }: Figures) =>
  [`${approved} of ${total} approved`, pending > 0 && withOthers > 0 && `${withOthers} with others`, sentBack > 0 && `${sentBack} sent back`, sentText({ lastSentAt })].filter(Boolean).join(' · ');

interface ApprovalBoardProps {
  search: string;
  storeId?: string | null;
  layout: ApprovalLayout;
}

/** One card or row per checklist, with its stores nested inside. Opening one shows every response it got, date by date. */
export const ApprovalBoard = ({ search, storeId = null, layout }: ApprovalBoardProps) => {
  const [days, setDays] = useApprovalRange();
  const { data, isPending, isError, isPlaceholderData, refetch } = useApprovalBoardQuery(days);
  const groups = useMemo(() => boardGroups(data ?? [], search, storeId), [data, search, storeId]);
  const nested = groups.some((group) => group.stores.length > 1);
  const columns = groups.some((group) => group.withOthers > 0) ? COLUMNS_WITH_OTHERS : COLUMNS;
  const showStore = useMemo(() => new Set(data?.map((entry) => entry.storeId)).size > 1, [data]);

  const pathOf = (entry: ApprovalBoardEntry) => responsesPath(entry, days);

  if (isPending && layout === 'table') return <TableSkeleton label="Loading checklists" />;
  if (isPending) {
    return (
      <div className={COMPACT_GRID} role="status" aria-label="Loading checklists">
        {Array.from({ length: SKELETON_CARDS }, (_, i) => <CompactCardSkeleton key={i} footer={false} facts={0} />)}
      </div>
    );
  }
  if (isError && !data) return <InlineError message="We couldn't load the checklists. Check your connection and try again." onRetry={() => void refetch()} />;

  return (
    <div className="flex min-w-0 flex-col gap-2" aria-busy={isPlaceholderData}>
      {groups.length > 0 ? layout === 'table' ? <StoreBoardTable caption="Checklists sent in for approval" heading="Checklist" groups={groups} columns={columns} timeColumn={SENT_COLUMN} pathOf={pathOf} /> : (
        <ul className={cn(COMPACT_GRID, nested && 'items-start')}>
          {groups.map((group) => {
            const { key, name, stores, total, approved, sentBack } = group;
            return (
              <li key={key} className="grid min-w-0">
                {stores.length > 1 ? (
                  <StoreGroupCard
                    name={name}
                    line={progressLine(group)}
                    chip={<PendingChip pending={group.pending} withOthers={group.withOthers} />}
                    stores={stores.map((entry) => ({ key: entryKey(entry), storeName: entry.storeName, to: pathOf(entry), line: progressLine(entry), chip: <PendingChip pending={entry.pending} withOthers={entry.withOthers} /> }))}
                  />
                ) : (
                  <StoreBoardCard
                    name={name}
                    storeName={showStore ? stores[0].storeName : undefined}
                    note={sentText(group)}
                    to={pathOf(stores[0])}
                    line={progressLine(group)}
                    chip={<PendingChip pending={group.pending} withOthers={group.withOthers} />}
                    figures={[{ label: 'Total', value: total }, { label: 'Approved', value: approved, tone: 'text-success' }, { label: 'Sent back', value: sentBack, tone: 'text-danger' }]}
                  />
                )}
              </li>
            );
          })}
        </ul>
      ) : data?.length ? (
        <EmptyState icon={SearchX} title="No checklists match" description="Try another name or store." />
      ) : (
        <EmptyState icon={CheckCircle2} tone="success" title="No checklists to approve" description="They show here once a store sends one in." />
      )}
      <RangeFooter days={days} loading={isPlaceholderData} onChange={setDays} />
    </div>
  );
};
