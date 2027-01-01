import { useEffect, useMemo, useRef, useState } from 'react';
import { CreateButton } from '../../components/createButton';
import { useSearchParams } from 'react-router';
import { Plus, FileSpreadsheet, AlertCircle, Inbox, LayoutList, Kanban, Table2, GanttChartSquare, UserCheck, PenLine, FileClock, Hand, Layers, TicketCheck, FilterX } from 'lucide-react';
import { PageNav, Fab, ViewToggle, EmptyState, InlineError, Button, SearchField, type ViewTab, PageBackButton } from '../../components';
import { CreatedRangeBanner, CreatedRangePicker, ScoreDrillBanner } from '../../components/createdRangeBanner';
import { useCreatedRange } from '../../lib/createdRange';
import { ticketMatchesDrill, useScoreDrill } from '../../lib/scoreDrill';
import { useAuth } from '@/context/AuthContext';
import { OWN_SCOPE_ROLES } from '../../api/auth';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useDepartmentsQuery, useStoresQuery, useAssignableUsersQuery, useTicketsBoardQuery, useTicketsPagedQuery, ticketDetailQueryOptions, BOARD_MAX_TICKETS } from './hook';
import { useDebouncedValue } from '../../lib/useDebouncedValue';
import { NoticeBanner } from '../../components/noticeBanner';
import { PhoneScopeSwitch } from '../../components/phoneScopeSwitch/PhoneScopeSwitch';
import { useCategoriesQuery } from '../settings/hook';
import { useTagsQuery } from '../tags/hook';
import { TicketForm } from './TicketForm';
import { TicketDetail } from './TicketDetail';
import { TicketBoard } from './TicketBoard';
import { TicketTable } from './TicketTable';
import { TicketTimeline } from './TicketTimeline';
import { TicketBulkImportModal } from './bulkImport/TicketBulkImportModal';
import { ExportDialog } from '../reports';
import { TicketListSkeleton } from './list/TicketListSkeleton';
import { TicketGroupedList } from './list/TicketGroupedList';
import { TicketQuickStats } from './list/TicketQuickStats';
import { useTicketOrganizer, useTicketViewState, ticketServerQuery, type TicketServerExtras, type TicketView } from './useTicketOrganizer';
import { TicketSettingsMenu } from './TicketSettingsMenu';
import { TicketActiveTags } from './TicketActiveTags';
import type { Ticket } from '../../api/ticket';
import type { Draft } from '../../api/drafts';
import { useDraftsQuery } from '../drafts/hook';
import { DraftsDialog } from '../drafts/DraftsDialog';
import { useViewSwap } from '@/lib/useViewSwap';
import type { ScopeFilter } from './list/ticketFilters';
import { cn } from '@/lib/utils';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PhoneEmpty } from '../tasks/phone/PhoneEmpty';
import { PhoneListSkeleton } from '../tasks/phone/PhoneListRow';
import { PhoneListToolbar } from '../tasks/phone/PhoneListToolbar';
import { PHONE_PAGE_TINT } from '../tasks/phone/phoneTaskDisplay';
import { PhoneTicketFilter } from './phone/PhoneTicketFilter';
import { PhoneTicketList } from './phone/PhoneTicketList';
import { useTabSlide } from '@/lib/useTabSlide';
import { RollingCount } from '../../components/rollingCount';

const TICKET_SCOPES: readonly ScopeFilter[] = ['ALL', 'ASSIGNED_TO_ME', 'CREATED_BY_ME', 'TO_CLAIM'];

const PHONE_TABS: { value: ScopeFilter; label: string }[] = [
  { value: 'ASSIGNED_TO_ME', label: 'My own' },
  { value: 'CREATED_BY_ME', label: 'By me' },
  { value: 'TO_CLAIM', label: 'To claim' },
  { value: 'ALL', label: 'All' },
];

const VIEW_TABS: ViewTab<TicketView>[] = [
  { key: 'list', label: 'List', icon: LayoutList },
  { key: 'board', label: 'Board', icon: Kanban, mobileHidden: true },
  { key: 'table', label: 'Table', icon: Table2, mobileHidden: true },
  { key: 'timeline', label: 'Timeline', icon: GanttChartSquare, mobileHidden: true },
];

export const TicketList = () => {
  const { user } = useAuth();
  const isPhone = useIsPhone();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [showDrafts, setShowDrafts] = useState(false);
  const [openDraft, setOpenDraft] = useState<Draft | null>(null);
  const { data: drafts } = useDraftsQuery('TICKET');
  const draftCount = drafts?.length ?? 0;

  const { data: departments } = useDepartmentsQuery();
  const { data: stores } = useStoresQuery();
  const { data: categories } = useCategoriesQuery();
  const { data: assignableUsers } = useAssignableUsersQuery();
  const { data: tags } = useTagsQuery();
  const departmentNames = useMemo(
    () => new Map((departments ?? []).map(d => [d.id, d.name])),
    [departments],
  );
  const storeNames = useMemo(
    () => new Map((stores ?? []).map(s => [s.id, s.name])),
    [stores],
  );
  const categoryNames = useMemo(
    () => new Map((categories ?? []).map(c => [c.id, c.name])),
    [categories],
  );
  const assigneeNames = useMemo(
    () => new Map((assignableUsers ?? []).map(u => [u.id, `${u.firstName} ${u.lastName ?? ''}`.trim()])),
    [assignableUsers],
  );
  const subcategoryNames = useMemo(
    () => new Map((categories ?? []).flatMap(c => c.subcategories.map(s => [s.id, s.name] as const))),
    [categories],
  );
  const labelNames = useMemo(
    () => new Map((tags ?? []).map(t => [t.id, t.name])),
    [tags],
  );

  const [searchParams, setSearchParams] = useSearchParams();
  const assigneeIdFilter = searchParams.get('assigneeIds') ?? undefined;
  const selfLink = !!assigneeIdFilter && assigneeIdFilter === user?.id;
  const viewState = useTicketViewState(user);
  const { stageRef, swapView } = useViewSwap(viewState.view, viewState.setView);
  useTabSlide(stageRef, TICKET_SCOPES.indexOf(viewState.scopeFilter));
  const paged = viewState.view === 'list' || viewState.view === 'table';
  const personId = selfLink ? undefined : assigneeIdFilter;
  const boardQuery = useTicketsBoardQuery(!paged, personId);
  const createdRange = useCreatedRange();
  const scoreDrill = useScoreDrill(true);
  const debouncedSearch = useDebouncedValue(viewState.search, 300);
  const dueSla = scoreDrill.sla === 'closed_late' || scoreDrill.sla === 'closed_on_time' || scoreDrill.sla === 'not_done' ? scoreDrill.sla : undefined;
  const serverExtras = useMemo<TicketServerExtras>(() => ({
    personId,
    drillDepartmentId: scoreDrill.departmentId ?? undefined,
    drillStoreId: scoreDrill.storeId ?? undefined,
    createdFrom: createdRange.range?.from,
    createdTo: createdRange.range?.to,
    dueFrom: scoreDrill.due?.from,
    dueTo: scoreDrill.due?.to,
    sla: dueSla,
  }), [personId, scoreDrill.departmentId, scoreDrill.storeId, scoreDrill.due, dueSla, createdRange.range]);
  const { filters: stateFilters, sort: stateSort, scopeFilter: stateScope, quickFilter: stateQuick, page: statePage } = viewState;
  const serverQuery = useMemo(
    () => ticketServerQuery({ filters: stateFilters, sort: stateSort, scopeFilter: stateScope, quickFilter: stateQuick, page: statePage }, debouncedSearch, serverExtras),
    [stateFilters, stateSort, stateScope, stateQuick, statePage, debouncedSearch, serverExtras],
  );
  const pageQuery = useTicketsPagedQuery(serverQuery, paged);
  const allTicketsData = boardQuery.data;
  const isPending = paged ? pageQuery.isPending : boardQuery.isPending;
  const isError = paged ? pageQuery.isError : boardQuery.isError;
  const refetch = paged ? pageQuery.refetch : boardQuery.refetch;
  const ticketsInRange = useMemo(() => {
    const everything = allTicketsData ?? [];
    const created = createdRange.range ? everything.filter((t) => createdRange.matches(t.createdAt)) : everything;
    return scoreDrill.active ? created.filter((t) => ticketMatchesDrill(scoreDrill, t)) : created;
  }, [allTicketsData, createdRange, scoreDrill]);
  const serverPage = useMemo(
    () => (paged && pageQuery.data ? { tickets: pageQuery.data.data, total: pageQuery.data.meta.total, counts: pageQuery.data.meta.counts } : null),
    [paged, pageQuery.data],
  );
  const organizer = useTicketOrganizer(viewState, ticketsInRange, user, departmentNames, paged ? serverPage ?? { tickets: [], total: 0 } : null);
  const { setScopeFilter } = organizer;
  const loadedTickets = paged ? serverPage?.tickets : allTicketsData;
  useEffect(() => {
    if (!selfLink) return;
    setScopeFilter('ASSIGNED_TO_ME');
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      params.delete('assigneeIds');
      return params;
    }, { replace: true });
  }, [selfLink, setScopeFilter, setSearchParams]);
  const { page: currentPage, safePage: clampedPage, setPage: setCurrentPage } = organizer;
  useEffect(() => {
    if (paged && pageQuery.isSuccess && !pageQuery.isPlaceholderData && currentPage !== clampedPage) setCurrentPage(clampedPage);
  }, [paged, pageQuery.isSuccess, pageQuery.isPlaceholderData, currentPage, clampedPage, setCurrentPage]);
  const resultsTopRef = useRef<HTMLDivElement>(null);
  const changePage = (page: number) => {
    organizer.setPage(page);
    resultsTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    const openId = searchParams.get('open');
    if (!openId || !loadedTickets) return;
    const match = loadedTickets.find((t) => t.id === openId);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (match) setSelectedTicket(match);
    else {
      queryClient
        .fetchQuery({ ...ticketDetailQueryOptions(openId), retry: false, staleTime: 30_000 })
        .then((ticket) => setSelectedTicket(ticket))
        .catch(() => toast.error("We couldn't open that ticket. It may have been removed, or it isn't one you can see."));
    }
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('open');
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, loadedTickets]);

  useEffect(() => {
    if (!searchParams.get('create')) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setShowForm(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('create');
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const isVerifier = user?.role === 'PC' || user?.role === 'ADMIN';
  const canExport = user?.role === 'ADMIN' || user?.role === 'PC';
  const ownScopeOnly = !!user && OWN_SCOPE_ROLES.includes(user.role);

  const filterProps = {
    isOpen: showOptions,
    setIsOpen: setShowOptions,
    organizer,
    departments: ownScopeOnly ? undefined : departments,
    assignableUsers: ownScopeOnly ? undefined : assignableUsers,
    categories,
    tags,
    canExport,
    onExport: () => setShowExport(true),
  };
  const setSearch = (value: string) => { organizer.setSearch(value); organizer.setPage(1); };
  const setScope = (value: ScopeFilter) => { organizer.setScopeFilter(value); organizer.setPage(1); };
  const openForm = () => setShowForm(true);
  const emptyList = organizer.hasActiveFilters
    ? {
        title: 'No tickets match',
        text: organizer.quickFilter
          ? `No ${{ pending: 'pending', completed: 'completed', due: 'on time', delayed: 'delayed' }[organizer.quickFilter]} tickets right now. Clear the filter to see all of them.`
          : 'Nothing fits these filters. Clear them to see more.',
        action: { label: 'Clear all filters', onClick: organizer.handleResetFilters },
      }
    : { title: 'No tickets yet', text: 'Tickets you raise or are given show up here.', action: { label: 'New ticket', onClick: openForm } };
  // On a phone the tabs are always in view, so only a filter or a search counts as one, and clearing keeps the tab.
  const phoneFiltered = organizer.activeCount > 0 || !!organizer.quickFilter || !!organizer.search;
  const clearOnPhone = () => { organizer.handleResetFilters(); organizer.setScopeFilter(organizer.scopeFilter); };
  const phoneEmpty = phoneFiltered
    ? { title: 'No tickets match', text: 'Nothing fits this search or filter.', action: { label: 'Clear filters', onClick: clearOnPhone } }
    : organizer.scopeFilter === 'TO_CLAIM'
      ? { title: 'Nothing to claim', text: 'New tickets for your team show up here.', action: undefined }
      : { title: 'No tickets yet', text: 'Tickets you raise or are given show up here.', action: { label: 'New ticket', onClick: openForm } };

  const fab = (
    <Fab
      sheetTitle={isPhone ? 'Add a ticket' : 'Create'}
      actions={[
        { key: 'create', label: 'New ticket', description: 'Report an issue or ask for help', icon: Plus, onClick: openForm },
        ...(isPhone && draftCount > 0 ? [{ key: 'drafts', label: 'Drafts', description: `${draftCount} saved, not sent yet`, icon: FileClock, tone: 'bg-status-verify', onClick: () => setShowDrafts(true) }] : []),
        ...(isVerifier ? [{ key: 'bulk-import', label: isPhone ? 'Add from a file' : 'Bulk import', description: 'Add many from an Excel or CSV file', icon: FileSpreadsheet, tone: 'bg-success-strong', onClick: () => setShowBulkImport(true) }] : []),
      ]}
    />
  );

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-(--container-width) flex-col gap-3 pt-2.5 max-sm:isolate max-sm:-mt-3.5 max-sm:pt-0">
      {isPhone && <div aria-hidden="true" className={cn('fixed inset-0 -z-10', PHONE_PAGE_TINT)} />}
      <PageBackButton />
      <CreatedRangeBanner range={createdRange.range} onClear={createdRange.clear} noun="tickets" />
      <ScoreDrillBanner
        drill={scoreDrill}
        noun="tickets"
        scopeLabel={[scoreDrill.departmentId && departmentNames.get(scoreDrill.departmentId), scoreDrill.storeId && storeNames.get(scoreDrill.storeId)].filter(Boolean).join(', ') || undefined}
      />

      <div className="flex flex-col gap-3">
        <h1 className="sr-only">Tickets</h1>

        {isPhone ? (
          <PhoneListToolbar
            noun="tickets"
            scope={{ value: organizer.scopeFilter, onChange: setScope, tabs: PHONE_TABS }}
            search={organizer.search}
            onSearch={setSearch}
            actions={<><PhoneTicketFilter {...filterProps} />{fab}</>}
            counts={organizer.quickCounts}
            countsReady={!!loadedTickets}
            quickFilter={organizer.quickFilter}
            onQuickFilter={organizer.toggleQuickFilter}
          />
        ) : <>
        <TicketQuickStats
          counts={organizer.quickCounts}
          active={organizer.quickFilter}
          onToggle={organizer.toggleQuickFilter}
          isLoading={isPending}
          error={isError && (paged ? !pageQuery.data : !boardQuery.data)}
          onRetry={() => void refetch()}
        />

        <div className="flex items-center gap-x-3 gap-y-2 flex-wrap min-w-0">
          <div className="hidden sm:block shrink-0">
            <ViewToggle tabs={VIEW_TABS} value={organizer.view} onChange={swapView} storageKey={`view:tickets:${user?.id ?? 'anon'}`} />
          </div>
          <SearchField
            value={organizer.search}
            onChange={setSearch}
            label="Search tickets by title or description"
            placeholder="Search tickets"
            className="order-1 sm:order-none sm:basis-48 lg:max-w-xs"
          />
          <PhoneScopeSwitch
            options={[
              user && (user.role === 'ADMIN' || user.role === 'PC') ? { value: 'ALL', label: 'Overall', icon: Layers } : { value: 'ALL', label: 'All', icon: Layers },
              { value: 'ASSIGNED_TO_ME', label: 'My own', icon: UserCheck },
              { value: 'CREATED_BY_ME', label: 'By me', icon: PenLine },
              { value: 'TO_CLAIM', label: 'To claim', icon: Hand },
            ]}
            value={organizer.scopeFilter}
            allValue="ALL"
            onChange={setScope}
          />

          <div className="order-2 sm:order-none flex items-center gap-x-2 gap-y-2 shrink-0 ml-auto">
            <CreatedRangePicker createdRange={createdRange} className="hidden sm:inline-flex shrink-0" />
            {draftCount > 0 && (
              <Button variant="outline" size="sm" onClick={() => setShowDrafts(true)} className="h-9 max-sm:h-11 font-display font-semibold">
                <FileClock size={16} aria-hidden />
                <span className="max-sm:sr-only">Drafts</span>
                <span className="t-meta font-bold tabular-nums text-primary-700 dark:text-primary-300"><RollingCount value={draftCount} /></span>
              </Button>
            )}
            <div className={ownScopeOnly ? 'hidden sm:contents' : 'contents'}>
              <TicketSettingsMenu {...filterProps} />
            </div>
            <CreateButton
              label="New ticket"
              onClick={openForm}
              className="hidden md:inline-flex"
              menu={isVerifier ? [{ key: 'bulk', label: 'Bulk import', hint: 'Add many from an Excel or CSV file', icon: FileSpreadsheet, tone: 'bg-success-strong', onSelect: () => setShowBulkImport(true) }] : undefined}
              menuLabel="More ways to add tickets"
            />
            {fab}
          </div>
        </div>
        </>}
        <TicketActiveTags
          phone={isPhone}
          organizer={organizer}
          allTickets={loadedTickets ?? []}
          departmentNames={departmentNames}
          personNames={assigneeNames}
          labelNames={labelNames}
          categoryNames={categoryNames}
          subcategoryNames={subcategoryNames}
        />
      </div>

      <div ref={resultsTopRef} className="flex scroll-mt-24 flex-col gap-3">
        {isError && (
          <InlineError
            message="Tickets didn't load. Check your connection and try again."
            onRetry={() => { void refetch(); }}
          />
        )}

        {!isPending && !isError && !paged && (allTicketsData?.length ?? 0) >= BOARD_MAX_TICKETS && (
          <NoticeBanner tone="warning" icon={AlertCircle}>
            Showing the newest {BOARD_MAX_TICKETS.toLocaleString()} tickets. Older ones are not listed here.
          </NoticeBanner>
        )}

        {!isPending && !isError && organizer.resultTotal === 0 && (
          isPhone
            ? <PhoneEmpty icon={phoneFiltered ? FilterX : TicketCheck} title={phoneEmpty.title} text={phoneEmpty.text}>
                {phoneEmpty.action && <Button variant={phoneFiltered ? 'outline' : 'primary'} className="mt-2 h-11 font-display" onClick={phoneEmpty.action.onClick}>{phoneEmpty.action.label}</Button>}
              </PhoneEmpty>
            : <EmptyState icon={Inbox} size="compact" title={emptyList.title} description={emptyList.text} action={emptyList.action} />
        )}

        <div ref={stageRef} className="relative empty:hidden">
          {isPending && (isPhone ? <PhoneListSkeleton label="Loading tickets" rows={8} /> : <TicketListSkeleton view={organizer.view} />)}

          {organizer.view === 'list' && isPhone && !isPending && organizer.resultTotal > 0 && (
            <PhoneTicketList
              tickets={organizer.pagedSorted}
              assigneeNames={assigneeNames}
              departmentNames={departmentNames}
              toClaim={organizer.scopeFilter === 'TO_CLAIM'}
              complete={organizer.totalPages === 1}
              onOpen={setSelectedTicket}
            />
          )}

          {organizer.view === 'list' && !isPhone && !isPending && organizer.resultTotal > 0 && (
            <TicketGroupedList
              groups={organizer.groups}
              groupBy={organizer.groupBy}
              onSelectTicket={setSelectedTicket}
              departmentNames={departmentNames}
            />
          )}

          {organizer.view === 'board' && !isPending && organizer.resultTotal > 0 && (
            <TicketBoard
              tickets={organizer.sorted}
              departmentNames={departmentNames}
              onOpen={setSelectedTicket}
            />
          )}

          {organizer.view === 'table' && !isPending && organizer.resultTotal > 0 && (
            <TicketTable
              tickets={organizer.sorted}
              departmentNames={departmentNames}
              storeNames={storeNames}
              categoryNames={categoryNames}
              assigneeNames={assigneeNames}
              onOpen={setSelectedTicket}
            />
          )}

          {organizer.view === 'timeline' && !isPending && organizer.resultTotal > 0 && (
            <TicketTimeline tickets={organizer.sorted} onOpen={setSelectedTicket} />
          )}
        </div>
      </div>

      {paged && organizer.totalPages > 1 && (
        <div className="pt-4 border-t border-border/40 flex justify-center">
          <PageNav page={organizer.safePage} totalPages={organizer.totalPages} onPageChange={changePage} />
        </div>
      )}

      {showForm && <TicketForm onClose={() => setShowForm(false)} />}
      {openDraft && <TicketForm key={openDraft.id} draft={openDraft} onClose={() => setOpenDraft(null)} />}
      <DraftsDialog
        kind="TICKET"
        open={showDrafts}
        onClose={() => setShowDrafts(false)}
        onOpenDraft={(d) => { setShowDrafts(false); setOpenDraft(d); }}
      />
      {showBulkImport && <TicketBulkImportModal onClose={() => setShowBulkImport(false)} />}
      {showExport && (
        <ExportDialog
          reportModule="tickets"
          title="Export tickets"
          description="Download tickets by department: a summary, a week or month breakdown, and every ticket in the period."
          onClose={() => setShowExport(false)}
        />
      )}
      {selectedTicket && <TicketDetail ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />}
    </div>
  );
};