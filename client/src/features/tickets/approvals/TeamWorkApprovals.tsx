import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { Check, CheckCircle2, CheckSquare, Clock, Hand, Inbox, type LucideIcon } from 'lucide-react';
import { EmptyState, IconChip, InlineError, LoadIn, SearchField, Skeleton, SmoothCards } from '../../../components';
import { WORK_GRID_CLASS } from '../../../components/workCard';
import { StatusFigureStats, type StatusFigureItem } from '../../dashboard/StatusFigureStats';
import { canApproveTicket, isDepartmentHeadOf, stageOf, taskApprovalSubject } from '../../../lib/ticketApproval';
import { useApprovers } from '../../checklist/useApprovalCover';
import { approveTaskRun, approveTicketRun, rejectTaskRun, rejectTicketRun, type ChecklistCorrection } from '../../verification/decisionRequests';
import { TaskRow, TicketRow } from '../../verification/TicketTaskRows';
import { usePendingTasksQuery } from '../../verification/usePendingTasksQuery';
import { useDeferredDecisions } from '../../verification/useDeferredDecisions';
import { useNow } from '../../verification/useChecklistQueue';
import { useRefreshAfterDecision } from '../../verification/useRefreshAfterDecision';
import { formatWaiting } from '../../verification/verificationModel';
import { useDepartmentsQuery, useTicketsAwaitingClaimQuery, useTicketsAwaitingHeadQuery, useTicketsByStatusQuery } from '../hook';
import { UnclaimedTicketRow } from './UnclaimedTicketRow';
import { HeadRequestRow } from './HeadRequestRow';
import { useAssignableUsersQuery, useTasksAwaitingHeadQuery } from '../../tasks/hook';
import { HeadTaskRequestRow } from '../../tasks/HeadTaskRequestRow';
import { awaitingRequests } from '../../tasks/taskFlow';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneCountPills } from '../../tasks/phone/PhoneCountPills';
import { PhoneEmpty } from '../../tasks/phone/PhoneEmpty';
import { PhoneListSection, PhoneListSkeleton } from '../../tasks/phone/PhoneListRow';
import type { Ticket } from '../../../api/ticket';
import type { Task } from '../../../api/task';
import { RollingCount } from '../../../components/rollingCount';

const NO_TICKETS: Ticket[] = [];
const NO_TASKS: Task[] = [];

type WorkStatus = 'all' | 'requests' | 'delegationRequests' | 'finished';

const STATUS_ITEMS: readonly StatusFigureItem<WorkStatus>[] = [
  { key: 'all', kind: 'pending', label: 'Waiting for you', short: 'Waiting', help: 'Everything waiting for your decision' },
  { key: 'requests', kind: 'due', label: 'Ticket requests', short: 'Tickets', help: 'New ticket requests for your department' },
  { key: 'delegationRequests', kind: 'total', label: 'Delegation requests', short: 'Delegations', help: 'New delegation requests for your department' },
  { key: 'finished', kind: 'completed', label: 'Finished work', short: 'Finished', help: 'Tickets and delegations your team finished, waiting for your approval' },
];

const PHONE_PILLS: readonly { key: WorkStatus; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'requests', label: 'Tickets' },
  { key: 'delegationRequests', label: 'Delegations' },
  { key: 'finished', label: 'Finished' },
];

const isWorkStatus = (value: string | null): value is WorkStatus => STATUS_ITEMS.some((item) => item.key === value);

const SHOWN_IN: Record<WorkStatus, readonly WorkStatus[]> = {
  all: ['requests', 'delegationRequests', 'finished'],
  requests: ['requests'],
  delegationRequests: ['delegationRequests'],
  finished: ['finished'],
};

type FinishedWork = { id: string; title: string; since: number } & ({ kind: 'ticket'; ticket: Ticket } | { kind: 'task'; task: Task });

const idOf = (item: { id: string }) => item.id;

const matches = (title: string, q: string) => !q || title.toLowerCase().includes(q);

/** A list section's title row: a soft icon tile, the name and its count, and one line of help from sm up. */
const SectionTitle = ({ icon: Icon, title, count, hint }: { icon: LucideIcon; title: string; count: number; hint: string }) => (
  <div className="flex flex-col gap-0.5">
    <h2 className="flex items-center gap-2 t-section font-display font-bold text-text">
      <span className="flex size-7 items-center justify-center rounded-lg bg-primary-500/10 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300" aria-hidden="true">
        <Icon size={16} strokeWidth={2.4} />
      </span>
      {title}
      <span className="font-normal text-text-muted tabular-nums"><RollingCount value={count} /></span>
    </h2>
    <p className="hidden t-meta font-medium text-text-muted sm:block">{hint}</p>
  </div>
);

export const TeamWorkApprovals = () => {
  const isPhone = useIsPhone();
  const [params, setParams] = useSearchParams();
  const rawStatus = params.get('status');
  const status: WorkStatus = isWorkStatus(rawStatus) ? rawStatus : 'all';
  const q = params.get('q') ?? '';
  const needle = q.trim().toLowerCase();
  const setParam = useCallback((key: string, value: string | null) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (value) next.set(key, value);
      else next.delete(key);
      return next;
    }, { replace: true });
  }, [setParams]);
  const toggleStatus = (key: WorkStatus) => setParam('status', key === 'all' || key === status ? null : key);
  const approvers = useApprovers();
  const now = useNow();
  const tasksQuery = usePendingTasksQuery('pending_approval');
  const finishedTicketsQuery = useTicketsByStatusQuery('PENDING_APPROVAL');
  const boardQuery = useTicketsAwaitingHeadQuery();
  const claimQuery = useTicketsAwaitingClaimQuery();
  const { data: departments } = useDepartmentsQuery();
  const allTasksQuery = useTasksAwaitingHeadQuery();
  const { data: people } = useAssignableUsersQuery();
  const refresh = useRefreshAfterDecision();
  const { heldIds, schedule } = useDeferredDecisions({ afterSaved: refresh });

  const requests = useMemo(
    () => (boardQuery.data ?? NO_TICKETS)
      .filter((t) => !!t.awaitingHeadApproval && !t.declinedAt && isDepartmentHeadOf(approvers, t))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [boardQuery.data, approvers],
  );
  const unclaimed = useMemo(
    () => (claimQuery.data ?? NO_TICKETS).filter((t) => isDepartmentHeadOf(approvers, t)),
    [claimQuery.data, approvers],
  );
  const delegationRequests = useMemo(() => awaitingRequests(allTasksQuery.data ?? NO_TASKS, approvers), [allTasksQuery.data, approvers]);
  const nameOf = (id: string | null | undefined) => {
    const person = id ? people?.find((p) => p.id === id) : undefined;
    return person ? `${person.firstName}${person.lastName ? ` ${person.lastName}` : ''}` : undefined;
  };
  const personName = (p: { firstName: string; lastName?: string | null } | null | undefined) => (p ? `${p.firstName}${p.lastName ? ` ${p.lastName}` : ''}` : undefined);
  const finishedTasks = tasksQuery.data?.data ?? NO_TASKS;
  const finishedTickets = finishedTicketsQuery.data?.data ?? NO_TICKETS;
  const finished = useMemo<FinishedWork[]>(() => {
    const sinceOf = (work: { submittedAt?: string | null; updatedAt: string }) => new Date(work.submittedAt ?? work.updatedAt).getTime();
    return [
      ...finishedTickets
        .filter((ticket) => stageOf(ticket) === 'HOD' && canApproveTicket(approvers, ticket))
        .map((ticket) => ({ kind: 'ticket' as const, id: ticket.id, title: ticket.title, since: sinceOf(ticket), ticket })),
      ...finishedTasks
        .filter((task) => stageOf(task) === 'HOD' && canApproveTicket(approvers, taskApprovalSubject(task)))
        .map((task) => ({ kind: 'task' as const, id: task.id, title: task.title, since: sinceOf(task), task })),
    ].filter((work) => !heldIds.has(work.id)).sort((a, b) => a.since - b.since);
  }, [finishedTickets, finishedTasks, approvers, heldIds]);
  const waitingTotal = finished.length + requests.length + delegationRequests.length;
  const oldestTimes = [
    ...finished.map((work) => work.since),
    ...requests.map((t) => new Date(t.createdAt).getTime()),
    ...delegationRequests.map((t) => new Date(t.createdAt).getTime()),
  ];
  const oldest = oldestTimes.length ? Math.min(...oldestTimes) : null;
  const loading = tasksQuery.isPending || finishedTicketsQuery.isPending || boardQuery.isPending || allTasksQuery.isPending;
  const failed = tasksQuery.isError || finishedTicketsQuery.isError || boardQuery.isError || allTasksQuery.isError;
  const counts: Record<WorkStatus, number> = { all: waitingTotal, requests: requests.length, delegationRequests: delegationRequests.length, finished: finished.length };
  const shown = SHOWN_IN[status];
  const visibleRequests = shown.includes('requests') ? requests.filter((t) => matches(t.title, needle)) : [];
  const visibleDelegationRequests = shown.includes('delegationRequests') ? delegationRequests.filter((t) => matches(t.title, needle)) : [];
  const visibleUnclaimed = status === 'all' ? unclaimed.filter((t) => matches(t.title, needle)) : [];
  const visibleFinished = shown.includes('finished') ? finished.filter((work) => matches(work.title, needle)) : [];
  const visibleTotal = visibleRequests.length + visibleDelegationRequests.length + visibleFinished.length;
  const listKey = `${status}|${needle}`;
  const filtering = status !== 'all' || !!needle;

  const refetchAll = () => { void tasksQuery.refetch(); void finishedTicketsQuery.refetch(); void boardQuery.refetch(); void allTasksQuery.refetch(); void claimQuery.refetch(); };

  const approveTask = useCallback((id: string, title: string) => {
    schedule({ id, kind: 'task', verb: 'Approved', label: title, run: approveTaskRun(id) });
  }, [schedule]);
  const sendBackTask = useCallback((id: string, title: string, note: string, correction?: ChecklistCorrection) => {
    schedule({ id, kind: 'task', verb: 'Sent back', label: title, run: rejectTaskRun(id, note, correction) });
  }, [schedule]);
  const approveTicket = useCallback((id: string, title: string) => {
    schedule({ id, kind: 'ticket', verb: 'Approved', label: title, run: approveTicketRun(id) });
  }, [schedule]);
  const sendBackTicket = useCallback((id: string, title: string, note: string, correction?: ChecklistCorrection) => {
    schedule({ id, kind: 'ticket', verb: 'Sent back', label: title, run: rejectTicketRun(id, note, correction) });
  }, [schedule]);

  const delegationRow = (task: Task) => (
    <HeadTaskRequestRow
      key={task.id}
      task={task}
      now={now}
      raiserName={personName(task.raisedBy) ?? nameOf(task.userId)}
      assigneeName={personName(task.assigneePerson) ?? nameOf(task.assigneeId)}
      departmentName={departments?.find((d) => d.id === task.departmentId)?.name}
    />
  );
  const finishedRow = (work: FinishedWork) => {
    const shared = {
      asCard: true,
      showHeadStage: false,
      now,
      departmentName: departments?.find((d) => d.id === (work.kind === 'ticket' ? work.ticket : work.task).departmentId)?.name ?? null,
    };
    return work.kind === 'ticket'
      ? <TicketRow key={work.id} ticket={work.ticket} {...shared} raisedByName={personName(work.ticket.raisedBy) ?? null} onApprove={approveTicket} onSendBack={sendBackTicket} />
      : <TaskRow key={work.id} task={work.task} {...shared} raisedByName={null} onApprove={approveTask} onSendBack={sendBackTask} />;
  };

  if (isPhone) {
    const ticketRow = (ticket: Ticket) => ({ ticket, now, departmentName: departments?.find((d) => d.id === ticket.departmentId)?.name });
    return (
      <div className="flex w-full flex-col gap-4">
        <PhoneCountPills fit label="Waiting for you" items={PHONE_PILLS} counts={counts} countsReady={!loading && !failed} active={status} onPick={toggleStatus} />
        {loading && <PhoneListSkeleton label="Loading approvals" />}
        {failed && <InlineError message="We couldn't load everything. Check your connection and try again." onRetry={refetchAll} />}
        {!loading && !failed && waitingTotal === 0 && visibleUnclaimed.length === 0 && !filtering && (
          <PhoneEmpty icon={Check} tone="done" title="Nothing waiting for you" text="No new requests and no finished work to check." />
        )}
        {!loading && !failed && filtering && visibleTotal + visibleUnclaimed.length === 0 && (
          <PhoneEmpty icon={Inbox} title={needle ? 'Nothing matches' : 'Nothing here'} text={needle ? 'Try a different word.' : 'Nothing of this kind is waiting for you.'} />
        )}
        {!loading && visibleRequests.length > 0 && (
          <PhoneListSection title="New tickets" count={visibleRequests.length}>
            {visibleRequests.map((ticket) => <HeadRequestRow key={ticket.id} {...ticketRow(ticket)} />)}
          </PhoneListSection>
        )}
        {!loading && visibleDelegationRequests.length > 0 && (
          <PhoneListSection title="New delegations" count={visibleDelegationRequests.length}>
            {visibleDelegationRequests.map(delegationRow)}
          </PhoneListSection>
        )}
        {!loading && visibleUnclaimed.length > 0 && (
          <PhoneListSection title="Nobody has claimed" count={visibleUnclaimed.length}>
            {visibleUnclaimed.map((ticket) => <UnclaimedTicketRow key={ticket.id} {...ticketRow(ticket)} />)}
          </PhoneListSection>
        )}
        {!loading && visibleFinished.length > 0 && (
          <PhoneListSection title="Finished work" count={visibleFinished.length}>
            {visibleFinished.map(finishedRow)}
          </PhoneListSection>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <StatusFigureStats
        label="Approvals summary"
        items={STATUS_ITEMS}
        counts={counts}
        active={status === 'all' ? null : status}
        onToggle={toggleStatus}
        isLoading={loading}
        error={failed}
        onRetry={refetchAll}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchField value={q} onChange={(value) => setParam('q', value || null)} label="Search approvals by title" placeholder="Search by title" className="sm:max-w-sm" />
        {!loading && !failed && oldest !== null && (
          <ul className="flex flex-wrap gap-2" aria-label="Summary">
            <li><IconChip icon={Clock} tone="bg-solid-muted" label={`Oldest ${formatWaiting(oldest, now)}`} /></li>
          </ul>
        )}
      </div>

      {loading && (
        <div className={WORK_GRID_CLASS} aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}
        </div>
      )}

      {failed && <InlineError message="We couldn't load everything. Check your connection and try again." onRetry={refetchAll} />}

      {!loading && !failed && waitingTotal === 0 && (
        <EmptyState icon={CheckCircle2} tone="success" title="Nothing waiting for you" description="No new requests and no finished work to check." />
      )}

      {!loading && !failed && waitingTotal > 0 && filtering && visibleTotal === 0 && (
        <EmptyState
          icon={Inbox}
          tone="neutral"
          title="Nothing matches"
          description="Try a different search or pick another card above."
          action={{ label: 'Clear filters', onClick: () => setParams((prev) => { const next = new URLSearchParams(prev); next.delete('status'); next.delete('q'); return next; }, { replace: true }) }}
        />
      )}

      {!loading && (
        <LoadIn className="flex flex-col gap-5 empty:hidden">
          {visibleRequests.length > 0 && (
            <section aria-label="New ticket requests" className="flex flex-col gap-3">
              <SectionTitle icon={Inbox} title="New tickets" count={visibleRequests.length} hint="Sent to your department. Nobody can start until you decide." />
              <div className={WORK_GRID_CLASS}>
                <SmoothCards key={listKey} items={visibleRequests} cardKey={idOf}>
                  {(ticket) => <HeadRequestRow
                    ticket={ticket}
                    now={now}
                    departmentName={departments?.find((d) => d.id === ticket.departmentId)?.name}
                  />}
                </SmoothCards>
              </div>
            </section>
          )}

          {visibleDelegationRequests.length > 0 && (
            <section aria-label="New delegation requests" className="flex flex-col gap-3">
              <SectionTitle icon={Inbox} title="New delegations" count={visibleDelegationRequests.length} hint="Given to your department. Nobody can start until you decide." />
              <div className={WORK_GRID_CLASS}>
                <SmoothCards key={listKey} items={visibleDelegationRequests} cardKey={idOf}>
                  {delegationRow}
                </SmoothCards>
              </div>
            </section>
          )}

          {!loading && !failed && visibleUnclaimed.length > 0 && (
            <section aria-label="Waiting to be claimed" className="flex flex-col gap-3">
              <SectionTitle icon={Hand} title="Waiting to be claimed" count={visibleUnclaimed.length} hint="Approved, but nobody has started. Give it to someone if it sits too long." />
              <div className={WORK_GRID_CLASS}>
                {visibleUnclaimed.map((ticket) => (
                  <UnclaimedTicketRow
                    key={ticket.id}
                    ticket={ticket}
                    now={now}
                    departmentName={departments?.find((d) => d.id === ticket.departmentId)?.name}
                  />
                ))}
              </div>
            </section>
          )}

          {visibleFinished.length > 0 && (
            <section aria-label="Finished work" className="flex flex-col gap-3">
              <SectionTitle icon={CheckSquare} title="Finished work" count={visibleFinished.length} hint="Done by your team. Check it, then approve or send it back." />
              <div className={WORK_GRID_CLASS}>
                <SmoothCards key={listKey} items={visibleFinished} cardKey={idOf}>
                  {finishedRow}
                </SmoothCards>
              </div>
            </section>
          )}
        </LoadIn>
      )}
    </div>
  );
};
