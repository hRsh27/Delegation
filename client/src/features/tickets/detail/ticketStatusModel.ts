import { roughSpan } from '../../../lib/duration';
import type { Ticket, TicketStatus, TicketStatusUpdate } from '../../../api/ticket';
import { isAwaitingAssigneeClaim, isAwaitingClaim, tatText } from '../claim/ticketClaim';
import { HAND_IN_LABEL } from './detailConstants';

export interface TicketMove {
  to: TicketStatus;
  label: string;
}

const NEXT_STEP: Partial<Record<TicketStatus, TicketMove>> = {
  OPEN: { to: 'IN_PROGRESS', label: 'Start work' },
  IN_PROGRESS: { to: 'PENDING_APPROVAL', label: HAND_IN_LABEL },
  ON_HOLD: { to: 'IN_PROGRESS', label: 'Resume work' },
};

const HOLD: TicketMove = { to: 'ON_HOLD', label: 'Put on hold' };
const BACK_TO_OPEN: TicketMove = { to: 'OPEN', label: 'Move back to Open' };

const OTHER_MOVES: Record<TicketStatus, TicketMove[]> = {
  OPEN: [{ to: 'PENDING_APPROVAL', label: HAND_IN_LABEL }, HOLD],
  IN_PROGRESS: [HOLD, BACK_TO_OPEN],
  ON_HOLD: [{ to: 'PENDING_APPROVAL', label: HAND_IN_LABEL }, BACK_TO_OPEN],
  PENDING_APPROVAL: [{ to: 'IN_PROGRESS', label: 'Send back' }],
  CLOSED: [{ to: 'IN_PROGRESS', label: 'Reopen' }],
};

/** Where a ticket can go from here. Only an admin or the PC can put it back to Open. */
export const ticketMoves = (from: TicketStatus, isVerifier: boolean): { next: TicketMove | null; others: TicketMove[] } => ({
  next: NEXT_STEP[from] ?? null,
  others: OTHER_MOVES[from].filter((move) => isVerifier || move.to !== 'OPEN'),
});

/** The update that handed the work in, while that hand-in still stands. */
export const ticketHandInOf = (ticket: Pick<Ticket, 'status' | 'statusUpdates'>): TicketStatusUpdate | null =>
  (ticket.status === 'PENDING_APPROVAL' || ticket.status === 'CLOSED'
    ? (ticket.statusUpdates ?? []).find((u) => u.toStatus === 'PENDING_APPROVAL')
    : null) ?? null;

/** The move that put it on hold, while it still is. */
export const ticketHoldOf = (ticket: Pick<Ticket, 'status' | 'statusUpdates'>): TicketStatusUpdate | null =>
  (ticket.status === 'ON_HOLD' && (ticket.statusUpdates ?? []).find((u) => u.toStatus === 'ON_HOLD')) || null;

type WaitingFields = Pick<Ticket,
  'status' | 'assigneeId' | 'assignee' | 'tatHours' | 'tatDueAt' | 'statusUpdates' | 'claimOpenedAt' | 'claimedAt' | 'awaitingHeadApproval' | 'declinedAt'>
  & Partial<Pick<Ticket, 'headClaimer' | 'assignmentApprover'>>;

const waitingForClaim = (ticket: WaitingFields, claimIsMine: boolean, departmentName: string | undefined): string => {
  const time = tatText(ticket.tatHours);
  const clock = time ? `${time} to finish, counted from the claim.` : 'The clock starts at the claim.';
  if (isAwaitingAssigneeClaim(ticket)) {
    const giver = ticket.headClaimer?.firstName ?? ticket.assignmentApprover?.firstName;
    return claimIsMine
      ? `${giver ? `${giver} gave this to you.` : 'Given to you.'} ${clock}`
      : `Waiting for ${ticket.assignee?.firstName ?? 'the assignee'} to claim it. ${clock}`;
  }
  return claimIsMine ? `First to claim gets it. ${clock}` : `Waiting for someone in ${departmentName ?? 'the department'} to claim it. ${clock}`;
};

/** Who has the ticket now, and how late it is. */
export const ticketWaitingLine = (
  ticket: WaitingFields,
  { now, viewerId, claimIsMine, departmentName }: { now: number; viewerId?: string; claimIsMine: boolean; departmentName?: string },
): { who: string; late: string | null } => {
  const mine = !!viewerId && ticket.assigneeId === viewerId;
  const name = ticket.assignee?.firstName;
  const overdueBy = ticket.tatDueAt ? now - new Date(ticket.tatDueAt).getTime() : 0;
  const late = overdueBy > 0 ? `Late by ${roughSpan(overdueBy)}` : null;

  if (isAwaitingClaim(ticket)) return { who: waitingForClaim(ticket, claimIsMine, departmentName), late };
  if (ticket.status === 'ON_HOLD') {
    const since = ticketHoldOf(ticket);
    return { who: since ? `On hold for ${roughSpan(now - new Date(since.createdAt).getTime())}` : 'On hold', late };
  }
  if (!name) return { who: 'Waiting for someone to be assigned', late };
  if (ticket.status === 'OPEN') return { who: mine ? 'Waiting for you to start' : `Waiting for ${name} to start`, late };
  return { who: mine ? 'You are working on it' : `${name} is working on it`, late };
};
