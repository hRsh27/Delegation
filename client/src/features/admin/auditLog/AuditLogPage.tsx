import { useCallback, useMemo, useState } from 'react';
import { CalendarDays, ClipboardCheck, ClipboardList, History, Layers, ListTree, Settings2, TicketCheck, Users, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PageNav, EmptyState, IconChip, InlineError, PageHeader, PANEL_CLASS, Skeleton, ViewToggle, type ViewTab } from '../../../components';
import { useAuditLogsQuery } from './hook';
import { useUsersQuery } from '../hook';
import { AuditLogFilters } from './AuditLogFilters';
import { AuditLogRow } from './AuditLogRow';
import { AuditLogListRow } from './AuditLogListRow';
import { useAuditIdResolvers } from './useAuditIdResolvers';
import { dayKey, dayHeading, countActiveFilters } from './auditLogDisplay';
import type { AuditGroup, AuditLog, AuditLogFilter } from '../../../api/auditLogs';

const TABS: { value: AuditGroup | ''; label: string; short?: string; icon: LucideIcon }[] = [
  { value: '', label: 'Everything', short: 'All', icon: Layers },
  { value: 'checklists', label: 'Checklists', icon: ClipboardCheck },
  { value: 'tickets', label: 'Tickets', icon: TicketCheck },
  { value: 'tasks', label: 'Delegations', icon: ClipboardList },
  { value: 'people', label: 'People', icon: Users },
  { value: 'settings', label: 'Settings', icon: Settings2 },
];

const ALL = 'all';

type AuditView = 'cards' | 'list';

const VIEW_TABS: ViewTab<AuditView>[] = [
  { key: 'cards', label: 'Cards' },
  { key: 'list', label: 'List' },
];

const LIST_FRAME = 'flex flex-col divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/60 bg-surface';

const plural = (n: number, one: string, many: string) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : many}`;

type DayGroup = { key: string; heading: string; logs: AuditLog[] };

const groupByDay = (logs: AuditLog[]): DayGroup[] => {
  const groups: DayGroup[] = [];
  for (const log of logs) {
    const key = dayKey(log.createdAt);
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.logs.push(log);
    else groups.push({ key, heading: dayHeading(log.createdAt), logs: [log] });
  }
  return groups;
};

const ListSkeleton = () => (
  <div className={LIST_FRAME}>
    {Array.from({ length: 8 }).map((_, i) => (
      <div key={i} className="flex items-start gap-3 px-3 py-2 sm:px-4">
        <Skeleton className="size-7 shrink-0 rounded-full" />
        <div className="flex flex-1 flex-col gap-1.5">
          <Skeleton className="h-4 w-3/4 max-w-md" />
          <Skeleton className="h-3 w-40" />
        </div>
        <Skeleton className="hidden h-4 w-24 shrink-0 sm:block" />
      </div>
    ))}
  </div>
);

const RowSkeleton = () => (
  <div className="flex items-stretch gap-3">
    <div className="hidden shrink-0 pt-3 sm:block">
      <Skeleton className="size-8 rounded-full" />
    </div>
    <div className={cn(PANEL_CLASS, 'flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4')}>
      <div className="flex items-start justify-between gap-3">
        <Skeleton className="h-4 w-3/4 max-w-md" />
        <Skeleton className="h-4 w-20 shrink-0" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-8 w-32 rounded-lg" />
      </div>
    </div>
  </div>
);

export const AuditLogPage = () => {
  const [filter, setFilter] = useState<AuditLogFilter>({ page: 1, limit: 30 });
  const [view, setView] = useState<AuditView>('cards');
  const { data, isPending, isError, isFetching, refetch } = useAuditLogsQuery(filter, { keepPrevious: true });
  const { data: users } = useUsersQuery();
  const resolvers = useAuditIdResolvers(true);

  const patchFilter = useCallback((patch: Partial<AuditLogFilter>) =>
    setFilter((prev) => ({ ...prev, ...patch, page: 1 })), []);

  const clearPanelFilters = useCallback(() =>
    setFilter((prev) => ({ page: 1, limit: prev.limit, group: prev.group })), []);

  const groups = useMemo(() => groupByDay(data?.data ?? []), [data?.data]);
  const hasFilters = countActiveFilters(filter) > 0 || !!filter.group;
  const shown = data?.data.length ?? 0;

  return (
    <div className="flex w-full flex-col gap-6 pt-2.5">
      <PageHeader
        icon={History}
        title="Audit Log"
        subtitle="Every change recorded across the app: who did what, and when."
      />

      <div className="flex flex-col gap-3">
        <div className="sm:overflow-x-auto">
          <Tabs
            value={filter.group || ALL}
            onValueChange={(value) => patchFilter({ group: value === ALL ? undefined : (value as AuditGroup), entityType: undefined })}
          >
            {/* Phones: a 3 by 2 grid with the icon above a short label, so no tab is cut off at the edge. */}
            <TabsList aria-label="Section" className="max-w-none max-sm:grid max-sm:h-auto max-sm:w-full max-sm:grid-cols-3 max-sm:gap-1 max-sm:rounded-xl max-sm:p-1">
              {TABS.map(({ value, label, short, icon: Icon }) => (
                <TabsTrigger key={value || ALL} value={value || ALL} className="min-h-11 shrink-0 sm:min-h-8 max-sm:h-auto max-sm:flex-col max-sm:gap-0.5 max-sm:rounded-lg max-sm:py-1.5 max-sm:t-meta">
                  <Icon className="size-4 sm:hidden" aria-hidden="true" />
                  {short ? (
                    <>
                      <span className="sm:hidden">{short}</span>
                      <span className="max-sm:hidden">{label}</span>
                    </>
                  ) : label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        <AuditLogFilters
          filter={filter}
          onChange={patchFilter}
          onClearAll={clearPanelFilters}
          users={users}
          trailing={(
            <>
              {data && (
                <span aria-live="polite" className="max-[379px]:hidden">
                  <IconChip icon={ListTree} tone="bg-primary-600" label={`${shown} of ${plural(data.meta.total, 'change', 'changes')}`} labelClassName="tabular-nums" />
                </span>
              )}
              <ViewToggle tabs={VIEW_TABS} value={view} onChange={setView} storageKey="view:audit-log" shortcuts={false} />
            </>
          )}
        />
      </div>

      {isError && <InlineError message="We couldn't load the audit log. Check your connection and try again." onRetry={() => refetch()} />}

      {isPending && view === 'list' && <ListSkeleton />}
      {isPending && view === 'cards' && (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)}
        </div>
      )}

      {!isPending && !isError && shown === 0 && (
        <EmptyState
          icon={History}
          title="Nothing recorded here yet"
          description="No changes match what you picked. Try another section, person or date range."
          action={hasFilters
            ? { label: 'Clear filters', onClick: () => setFilter({ page: 1, limit: filter.limit }) }
            : undefined}
        />
      )}

      {!isPending && !isError && shown > 0 && data && (
        <>
          <div className={cn('flex flex-col gap-6 transition-opacity duration-200', view === 'list' && 'gap-4', isFetching && 'opacity-60')} aria-busy={isFetching}>
            {groups.map((group) => (
              <section key={group.key} aria-label={group.heading} className={cn('flex flex-col', view === 'list' ? 'gap-2' : 'gap-3')}>
                <h2 className="sticky top-0 z-10 w-fit py-1">
                  <IconChip
                    icon={CalendarDays}
                    tone="bg-primary-800 dark:bg-primary-400"
                    label={`${group.heading}, ${plural(group.logs.length, 'change', 'changes')}`}
                    labelClassName="font-bold tabular-nums"
                  />
                </h2>
                {view === 'list' ? (
                  <ul className={LIST_FRAME}>
                    {group.logs.map((log) => <AuditLogListRow key={log.id} log={log} resolvers={resolvers} />)}
                  </ul>
                ) : (
                  <div className="flex flex-col">
                    {group.logs.map((log) => <AuditLogRow key={log.id} log={log} resolvers={resolvers} />)}
                  </div>
                )}
              </section>
            ))}
          </div>

          <PageNav
            page={data.meta.page}
            totalPages={data.meta.totalPages}
            onPageChange={(page) => setFilter((prev) => ({ ...prev, page }))}
          />
        </>
      )}
    </div>
  );
};
