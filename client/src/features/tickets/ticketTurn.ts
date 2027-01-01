import type { Ticket } from '../../api/ticket';
import { canApproveTicket } from '../../lib/ticketApproval';
import type { DepartmentLead } from '../../lib/departmentHead';
import { canClaim, canHeadDecide, isAwaitingAssigneeClaim, isAwaitingClaim } from './claim/ticketClaim';

type Person = DepartmentLead & { id: string };

export type TicketTurn = 'claim' | 'start' | 'resume' | 'finish' | 'review';

export const TICKET_TURN_LABEL: Record<TicketTurn, string> = {
  claim: 'Claim',
  start: 'Start',
  resume: 'Resume',
  finish: 'Finish',
  review: 'Review',
};

const WORK_ACTION: Partial<Record<Ticket['status'], TicketTurn>> = {
  OPEN: 'start',
  IN_PROGRESS: 'finish',
  ON_HOLD: 'resume',
};

/** What this person has to do next on a ticket, or null while it waits for somebody else. */
export const ticketTurnOf = (ticket: Ticket, user: Person | null | undefined, approvers: readonly Person[]): TicketTurn | null => {
  if (!user || ticket.declinedAt) return null;
  if (ticket.awaitingHeadApproval) return canHeadDecide(user, ticket) ? 'review' : null;
  if (isAwaitingClaim(ticket)) return canClaim(user, ticket) ? 'claim' : null;
  if (ticket.status === 'PENDING_APPROVAL') return canApproveTicket(approvers, ticket) ? 'review' : null;
  return ticket.assigneeId === user.id ? WORK_ACTION[ticket.status] ?? null : null;
};

export interface TicketRow {
  ticket: Ticket;
  action: TicketTurn | null;
}

export interface TicketGroup {
  title: string;
  rows: TicketRow[];
}

/** Splits a list by who has to act. Keeps the order it came in, and leaves empty groups out. */
export const groupTicketsByTurn = (tickets: readonly Ticket[], user: Person | null | undefined, approvers: readonly Person[]): TicketGroup[] => {
  const mine: TicketRow[] = [];
  const others: TicketRow[] = [];
  const done: TicketRow[] = [];
  for (const ticket of tickets) {
    const action = ticketTurnOf(ticket, user, approvers);
    if (action) mine.push({ ticket, action });
    else if (ticket.status === 'CLOSED' || ticket.declinedAt) done.push({ ticket, action });
    else others.push({ ticket, action });
  }
  return [{ title: 'Your turn', rows: mine }, { title: 'With others', rows: others }, { title: 'Done', rows: done }].filter((group) => group.rows.length);
};

/** What is still to claim: the tickets a head gave to this person first, then the ones open to the team. */
export const groupTicketsToClaim = (tickets: readonly Ticket[], user: Person | null | undefined, approvers: readonly Person[]): TicketGroup[] => {
  const given: TicketRow[] = [];
  const open: TicketRow[] = [];
  for (const ticket of tickets) (isAwaitingAssigneeClaim(ticket) ? given : open).push({ ticket, action: ticketTurnOf(ticket, user, approvers) });
  return [{ title: 'Given to you', rows: given }, { title: 'Open to your team', rows: open }].filter((group) => group.rows.length);
};
