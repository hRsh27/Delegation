import { useMemo } from 'react';
import type { Task } from '../../../api/task';
import type { Ticket } from '../../../api/ticket';
import { isDepartmentHeadOf } from '../../../lib/ticketApproval';
import { useApprovers } from '../../checklist/useApprovalCover';
import { useTasksAwaitingHeadQuery } from '../../tasks/hook';
import { awaitingRequests } from '../../tasks/taskFlow';
import { useTicketsAwaitingHeadQuery } from '../hook';

const NO_TICKETS: Ticket[] = [];
const NO_TASKS: Task[] = [];

/** New tickets and delegations nobody can start until this department head decides, oldest first. */
export const useHeadRequests = (enabled = true) => {
  const approvers = useApprovers();
  const ticketsQuery = useTicketsAwaitingHeadQuery(enabled);
  const tasksQuery = useTasksAwaitingHeadQuery(enabled);
  const tickets = useMemo(
    () => (ticketsQuery.data ?? NO_TICKETS)
      .filter((t) => !!t.awaitingHeadApproval && !t.declinedAt && isDepartmentHeadOf(approvers, t))
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()),
    [ticketsQuery.data, approvers],
  );
  const delegations = useMemo(() => awaitingRequests(tasksQuery.data ?? NO_TASKS, approvers), [tasksQuery.data, approvers]);
  return {
    tickets,
    delegations,
    isPending: enabled && (ticketsQuery.isPending || tasksQuery.isPending),
    isError: ticketsQuery.isError || tasksQuery.isError,
    refetch: () => { void ticketsQuery.refetch(); void tasksQuery.refetch(); },
  };
};
