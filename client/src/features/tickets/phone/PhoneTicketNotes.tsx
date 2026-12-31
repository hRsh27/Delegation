import type { Ticket } from '../../../api/ticket';
import { roughSpan } from '../../../lib/duration';
import { useSharedNow } from '../../../lib/useSharedNow';
import { PhoneNote } from '../../tasks/phone/PhoneNote';
import { tatText, wholeHours } from '../claim/ticketClaim';
import { TicketApprovalTrail } from '../detail/TicketApprovalTrail';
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

const HoldNote = ({ ticket }: { ticket: Ticket }) => {
  const now = useSharedNow();
  const since = ticket.statusUpdates?.find((u) => u.toStatus === 'ON_HOLD');
  const reason = since?.remark.trim().replace(/[.\s]+$/, '');
  return (
    <PhoneNote title={since ? `On hold for ${roughSpan(now - new Date(since.createdAt).getTime())}` : 'On hold'}>
      {reason && `${reason}. `}{ticket.tatDueAt && 'The due time keeps running.'}
    </PhoneNote>
  );
};

/** Decisions and notes on it, the newest matter first. */
export const PhoneTicketNotes = ({ ticket, onPreview, ...head }: PhoneTicketNotesProps) => {
  if (ticket.declinedAt) return <PhoneNote danger title={`${ticket.decliner?.firstName ?? 'The head'} declined this`}>{ticket.declineReason}</PhoneNote>;
  if (ticket.awaitingHeadApproval) return <HeadNote ticket={ticket} {...head} />;
  const finished = ticket.status === 'PENDING_APPROVAL' || ticket.status === 'CLOSED';
  return (
    <>
      {ticket.status === 'ON_HOLD' && <HoldNote ticket={ticket} />}
      {!finished && ticket.verificationNote && <PhoneNote danger title="Sent back for changes">{ticket.verificationNote}</PhoneNote>}
      <TicketHandIn ticket={ticket} onPreview={onPreview} />
      <TicketApprovalTrail ticket={ticket} />
      {ticket.status === 'CLOSED' && ticket.verificationNote && <PhoneNote title={ticket.autoClosedAt ? 'Closed automatically' : 'Approved'}>{ticket.verificationNote}</PhoneNote>}
    </>
  );
};
