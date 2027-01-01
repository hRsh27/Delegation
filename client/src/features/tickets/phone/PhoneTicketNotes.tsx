import type { Ticket } from '../../../api/ticket';
import { HoldNote } from '../../../components/remarks';
import { PhoneNote } from '../../tasks/phone/PhoneNote';
import { tatText, wholeHours } from '../claim/ticketClaim';
import { TicketApprovalTrail } from '../detail/TicketApprovalTrail';
import { ticketHoldOf } from '../detail/ticketStatusModel';
import { TicketHandIn } from '../detail/TicketHandIn';

interface PhoneTicketNotesProps {
  ticket: Ticket;
  teamName?: string;
  needsMyDecision: boolean;
  onPreview: (url: string, group?: string[]) => void;
}

const HeadNote = ({ ticket, teamName, needsMyDecision }: Omit<PhoneTicketNotesProps, 'onPreview'>) => {
  const asked = tatText(wholeHours(ticket.tatHours));
  if (needsMyDecision) {
    return (
      <PhoneNote title="Nobody can start until you decide">
        {asked && `${ticket.raisedBy?.firstName ?? 'They'} asked for ${asked}. `}You set the final time and can pick who does it.
      </PhoneNote>
    );
  }
  return (
    <PhoneNote title={ticket.headClaimer ? `${ticket.headClaimer.firstName} is deciding` : `Waiting for the ${teamName ? `${teamName} ` : ''}head`}>
      Nobody can start until it is approved.
    </PhoneNote>
  );
};

/** Decisions and notes on it, the newest matter first. */
export const PhoneTicketNotes = ({ ticket, onPreview, ...head }: PhoneTicketNotesProps) => {
  if (ticket.declinedAt) return <PhoneNote danger title={`${ticket.decliner?.firstName ?? 'The head'} declined this`}>{ticket.declineReason}</PhoneNote>;
  if (ticket.awaitingHeadApproval) return <HeadNote ticket={ticket} {...head} />;
  const hold = ticketHoldOf(ticket);
  const finished = ticket.status === 'PENDING_APPROVAL' || ticket.status === 'CLOSED';
  return (
    <>
      {ticket.status === 'ON_HOLD' && <HoldNote since={hold?.createdAt} by={hold?.changedByUser?.firstName} reason={hold?.remark} />}
      {!finished && ticket.verificationNote && <PhoneNote danger title="Sent back for changes">{ticket.verificationNote}</PhoneNote>}
      <TicketHandIn ticket={ticket} onPreview={onPreview} />
      <TicketApprovalTrail ticket={ticket} />
      {ticket.status === 'CLOSED' && ticket.verificationNote && <PhoneNote title={ticket.autoClosedAt ? 'Closed automatically' : 'Approved'}>{ticket.verificationNote}</PhoneNote>}
    </>
  );
};
