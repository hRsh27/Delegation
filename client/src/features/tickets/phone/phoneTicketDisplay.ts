import { Bell, Hourglass } from 'lucide-react';
import { getStatusChipMeta, type StatusChipStatus } from '../../../components/statusChip';
import type { Ticket } from '../../../api/ticket';
import { formatDayMonth } from '../../../lib/dateFormat';
import { roughSpan } from '../../../lib/duration';
import type { PhoneStatus } from '../../tasks/phone/phoneTaskDisplay';
import { isAwaitingClaim, isClaimable, tatText, wholeHours } from '../claim/ticketClaim';
import { STATUS_CONFIG } from '../ticketDisplay';


/** Every item needs a tick or a remark before the work can be handed in. */
export const openChecklistItems = (ticket: Pick<Ticket, 'checklists'>) =>
  (ticket.checklists ?? []).flatMap((list) => list.items ?? []).filter((item) => !item.isDone && !item.remarks?.trim());

export const phoneTicketStatus = (ticket: Ticket, needsMyDecision = false): PhoneStatus => {
  if (ticket.declinedAt) return getStatusChipMeta('declined');
  if (ticket.awaitingHeadApproval) {
    return needsMyDecision
      ? { label: 'Needs your decision', icon: Bell, tone: 'bg-alert' }
      : { label: 'Waiting for the head', icon: Hourglass, tone: 'bg-status-verify' };
  }
  return { ...getStatusChipMeta(ticket.status.toLowerCase() as StatusChipStatus), label: STATUS_CONFIG[ticket.status].label };
};

export const personName = (person: { firstName: string; lastName?: string | null } | null | undefined) =>
  (person ? `${person.firstName} ${person.lastName ?? ''}`.trim() : undefined);

export type NameOf = (id: string) => string | undefined;

export const assigneeNameOf = (ticket: Ticket, nameOf: NameOf) =>
  (ticket.assigneeId ? nameOf(ticket.assigneeId) ?? personName(ticket.assignee) ?? 'Someone' : undefined);

export const raiserNameOf = (ticket: Ticket, nameOf: NameOf) => nameOf(ticket.userId) ?? personName(ticket.raisedBy);

/** "8 hours to finish", for work whose clock starts at the claim. */
export const timeToFinish = (ticket: Pick<Ticket, 'tatHours'>) => {
  const time = tatText(wholeHours(ticket.tatHours));
  return time ? `${time} to finish` : 'No time set';
};

export interface TicketLine {
  who: string;
  when?: string;
  late?: boolean;
  /** Whose face stands for it. Left out for work anyone may take. */
  face?: string;
}

interface LineContext {
  now: number;
  userId?: string;
  nameOf: NameOf;
  teamName?: string;
  needsMyDecision: boolean;
}

const dayText = (iso: string, now: number): string => {
  const at = new Date(iso);
  const days = Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  return days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${formatDayMonth(at)}`;
};

/** "16 hours late", "Due tomorrow" or "Due 2 Jan". */
export const ticketDueText = ({ tatDueAt }: Pick<Ticket, 'tatDueAt'>, now: number): { text: string; late: boolean } => {
  if (!tatDueAt) return { text: 'No due time', late: false };
  const lateBy = now - new Date(tatDueAt).getTime();
  return lateBy > 0 ? { text: `${roughSpan(lateBy)} late`, late: true } : { text: dayText(tatDueAt, now), late: false };
};

/** Who has a ticket and what it waits for, in one short line. */
export const phoneTicketLine = (ticket: Ticket, { now, userId, nameOf, teamName, needsMyDecision }: LineContext): TicketLine => {
  const raiser = raiserNameOf(ticket, nameOf);
  const assignee = assigneeNameOf(ticket, nameOf);
  if (ticket.declinedAt) return { who: 'Declined', when: ticket.declineReason ?? undefined, face: raiser };
  if (ticket.awaitingHeadApproval) {
    const when = `Waiting ${roughSpan(now - new Date(ticket.createdAt).getTime())}`;
    if (!needsMyDecision) return { who: teamName ? `With the ${teamName} head` : 'With the head', when, face: raiser };
    return { who: raiser ? `From ${ticket.userId === userId ? 'you' : raiser}` : 'New ticket', when, face: raiser };
  }
  if (isClaimable(ticket)) return { who: 'Open to claim', when: timeToFinish(ticket) };
  const who = !assignee ? 'Nobody yet' : ticket.assigneeId === userId ? 'You' : assignee;
  if (isAwaitingClaim(ticket)) {
    const giver = ticket.headClaimer?.firstName ?? ticket.assignmentApprover?.firstName;
    if (ticket.assigneeId !== userId) return { who, when: 'Not claimed yet', face: assignee };
    return { who: giver ? `From ${giver}` : 'Given to you', when: timeToFinish(ticket), face: assignee };
  }
  if (ticket.status === 'PENDING_APPROVAL') return { who, when: 'Sent for approval', face: assignee };
  if (ticket.status === 'CLOSED') return { who, when: ticket.closedAt ? `Closed ${formatDayMonth(new Date(ticket.closedAt))}` : 'Closed', face: assignee };
  const due = ticketDueText(ticket, now);
  return { who, when: due.text, late: due.late, face: assignee };
};

export interface TicketRoute {
  first: string;
  then?: string;
}

/** Who acts on a new ticket, in order. `taker` is a first name, or null when the team claims it. */
export const ticketRoute = ({ team, headFirst, taker }: { team: string; headFirst: boolean; taker: string | null }): TicketRoute => {
  if (headFirst) return { first: `The ${team} head checks it first.`, then: taker ? `Then ${taker} gets it.` : 'Then anyone in the team can claim it.' };
  return { first: taker ? `${taker} gets it.` : `Anyone in ${team} can claim it.` };
};

export const TICKET_STEPS = ['Open', 'In progress', 'Approval', 'Closed'] as const;
const STEP_AT: Record<Ticket['status'], number> = { OPEN: 0, IN_PROGRESS: 1, ON_HOLD: 1, PENDING_APPROVAL: 2, CLOSED: 3 };

/** How far along the four steps it is. A declined ticket is on none of them. */
export const ticketStepAt = (ticket: Pick<Ticket, 'status' | 'declinedAt'>) => (ticket.declinedAt ? -1 : STEP_AT[ticket.status]);

/** The same line at the top of the ticket's own page, where there is room to say a little more. */
export const phoneTicketHeadline = (ticket: Ticket, context: LineContext): TicketLine => {
  const line = phoneTicketLine(ticket, context);
  if (ticket.declinedAt) return { who: 'Nobody', when: formatDayMonth(new Date(ticket.declinedAt)) };
  if (ticket.awaitingHeadApproval) {
    return context.needsMyDecision && ticket.raisedByDepartment ? { ...line, who: `${line.who}, ${ticket.raisedByDepartment}` } : line;
  }
  if (isClaimable(ticket)) return { who: `Anyone in ${context.teamName ?? 'the team'}`, when: line.when };
  if (ticket.assigneeId === context.userId) line.who = 'You';
  const doneAt = ticket.status === 'PENDING_APPROVAL' || ticket.status === 'CLOSED' ? ticket.submittedAt ?? ticket.closedAt : null;
  if (!doneAt || !ticket.tatDueAt) return line;
  const lateBy = new Date(doneAt).getTime() - new Date(ticket.tatDueAt).getTime();
  if (lateBy > 0) return { ...line, when: `${roughSpan(lateBy)} late`, late: true };
  return { ...line, when: ticket.status === 'CLOSED' ? 'On time' : dayText(ticket.tatDueAt, context.now) };
};
