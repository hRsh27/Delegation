import { memo } from 'react';
import { activateOnKey } from '../../../components/dataTable';
import {
  DeclinedNote, HoldReasonLine, TatText, WORK_CARD_CLASS, WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS,
} from '../../../components/workCard';
import { getChecklistProgress } from '../../../lib/checklistProgress';
import { formatDayMonth } from '../../../lib/dateFormat';
import { useSharedNow } from '../../../lib/useSharedNow';
import { isClaimable } from '../claim/ticketClaim';
import { usePrefetchTicket } from '../hook';
import { ticketHoldOf } from '../detail/ticketStatusModel';
import { ticketCategoryText, ticketCode, ticketTat } from '../ticketDisplay';
import { TicketFlowChips } from '../TicketFlowChips';
import { TicketCardClaim, TicketCardClaimChips, TicketCardPriority, TicketCardStatus, TicketCardTags } from './TicketCardParts';
import type { Ticket } from '../../../api/ticket';

interface TicketListCardProps {
  ticket: Ticket;
  /** Its place in the whole list, across the groups. */
  onOpen: (ticket: Ticket) => void;
  departmentName?: string;
  hideAssignee?: boolean;
}

const TicketTat = ({ ticket }: { ticket: Ticket }) => <TatText state={ticketTat(ticket, useSharedNow()).state} className="ml-auto" />;

/** The same card as a delegation: number, code and status, then the title, who and when, and what needs attention. */
const TicketListCardComponent = ({ ticket, onOpen, departmentName, hideAssignee = false }: TicketListCardProps) => {
  const { progress } = getChecklistProgress(ticket.checklists);
  const meta = [
    !hideAssignee && (ticket.assignee?.firstName ?? (isClaimable(ticket) ? 'Open to claim' : 'Nobody yet')),
    departmentName,
    ticketCategoryText(ticket),
    ticket.tatDueAt && `Due ${formatDayMonth(new Date(ticket.tatDueAt))}`,
    progress !== null && `${progress}% checked`,
  ].filter(Boolean).join(' • ');

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onOpen(ticket)}
      onKeyDown={activateOnKey<HTMLDivElement>(() => onOpen(ticket))}
      {...usePrefetchTicket(ticket.id)}
      className={WORK_CARD_CLASS}
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className={WORK_CODE_CLASS}>{ticketCode(ticket.id)}</span>
        <span className="ml-auto flex min-w-0"><TicketCardStatus ticket={ticket} /></span>
      </div>

      <span data-view-key={ticket.id} className={WORK_CARD_TITLE_CLASS}>{ticket.title}</span>
      {meta && <span className={WORK_META_CLASS} title={meta}>{meta}</span>}
      <HoldReasonLine reason={ticketHoldOf(ticket)?.remark} />
      {ticket.declinedAt && ticket.declineReason && <DeclinedNote reason={ticket.declineReason} by={ticket.decliner?.firstName} oneLine />}

      <div className="flex min-w-0 flex-wrap items-center gap-2 pt-1">
        <TicketCardPriority ticket={ticket} />
        <TicketFlowChips ticket={ticket} attentionOnly />
        <TicketCardClaimChips ticket={ticket} />
        <TicketCardTags ticket={ticket} />
        <TicketTat ticket={ticket} />
      </div>
      <TicketCardClaim ticket={ticket} departmentName={departmentName} />
    </div>
  );
};

export const TicketListCard = memo(TicketListCardComponent);
