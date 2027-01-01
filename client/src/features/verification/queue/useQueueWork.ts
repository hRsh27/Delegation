import { useMemo } from 'react';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import type { Task } from '../../../api/task';
import type { Ticket } from '../../../api/ticket';
import { useAuth } from '../../../context/AuthContext';
import { canApproveTicket, taskApprovalSubject } from '../../../lib/ticketApproval';
import { useTicketsByStatusQuery } from '../../tickets/hook';
import { useAutoLoadPages, useChecklistQueueQuery, useChecklistRows, useLateWithHeadQuery, type QueueLookups } from '../useChecklistQueue';
import { usePendingTasksQuery } from '../usePendingTasksQuery';
import { runWork, taskWork, ticketWork, type QueueWork, type WorkNames, type WorkOf } from './queueWork';

const NO_RUNS: ChecklistInstance[] = [];
const NO_TICKETS: Ticket[] = [];
const NO_TASKS: Task[] = [];

/** The sent-in checklists this person decides, loading every page. */
export const useRunsToApprove = (lookups: QueueLookups, watched: ChecklistInstance[] = NO_RUNS) => {
  const { user } = useAuth();
  const overHeads = user?.role === 'ADMIN';
  const query = useChecklistQueueQuery();
  useAutoLoadPages(query);
  const { data } = query;
  const runs = useMemo(() => [...(data?.pages.flatMap((p) => p.data) ?? NO_RUNS), ...watched], [data, watched]);
  const rows = useChecklistRows(runs, lookups);
  const work = useMemo(() => rows.map((row): WorkOf<'checklist'> => runWork(row, overHeads)), [rows, overHeads]);
  return {
    work,
    isPending: query.isPending,
    failed: query.isError && !data,
    hasMore: !!query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    loadMore: () => { void query.fetchNextPage(); },
    refetch: () => { void query.refetch(); },
  };
};

/** Everything finished that waits for a decision: checklists, tickets and delegations as one list. */
export const useQueueWork = (lookups: QueueLookups) => {
  const { user } = useAuth();
  const overHeads = user?.role === 'ADMIN';
  const { data: lateWithHead } = useLateWithHeadQuery();
  const runs = useRunsToApprove(lookups, lateWithHead);
  const ticketsQuery = useTicketsByStatusQuery('PENDING_APPROVAL');
  const tasksQuery = usePendingTasksQuery('pending_approval');
  const tickets = ticketsQuery.data?.data ?? NO_TICKETS;
  const tasks = tasksQuery.data?.data ?? NO_TASKS;

  const names = useMemo<WorkNames>(() => {
    const nameIn = (list: readonly { id: string; name: string }[]) => {
      const byId = new Map(list.map(({ id, name }) => [id, name]));
      return (id: string | null | undefined) => (id ? byId.get(id) : undefined);
    };
    const team = nameIn(lookups.departments);
    return { team: (id) => (id ? team(id) ?? 'Unknown team' : 'No team'), person: nameIn(lookups.people), store: nameIn(lookups.stores) };
  }, [lookups]);

  const work = useMemo<QueueWork[]>(() => [
    ...runs.work,
    ...tickets.filter((t) => canApproveTicket(user, t)).map((t) => ticketWork(t, { names, overHeads })),
    ...tasks.filter((t) => canApproveTicket(user, taskApprovalSubject(t))).map((t) => taskWork(t, { names, overHeads })),
  ], [runs.work, tickets, tasks, user, names, overHeads]);

  const ticketsFailed = ticketsQuery.isError && !ticketsQuery.data;
  const tasksFailed = tasksQuery.isError && !tasksQuery.data;
  return {
    ...runs,
    work,
    names,
    isPending: runs.isPending || ticketsQuery.isPending || tasksQuery.isPending,
    failed: runs.failed || ticketsFailed || tasksFailed,
    refetch: () => {
      if (runs.failed) runs.refetch();
      if (ticketsFailed) void ticketsQuery.refetch();
      if (tasksFailed) void tasksQuery.refetch();
    },
  };
};
