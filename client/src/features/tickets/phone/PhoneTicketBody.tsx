import type { ReactNode } from 'react';
import type { Ticket, TicketStatus } from '../../../api/ticket';
import { CodeChip } from '../../../components/codeChip';
import { ItemScoreCard } from '../../../components/itemScoreCard/ItemScoreCard';
import { ticketScore } from '../../../lib/itemScore';
import { ProgressUpdatesPanel } from '../detail/ProgressUpdatesPanel';
import { ticketHandInOf } from '../detail/ticketStatusModel';
import { TicketStatusHistory } from '../detail/TicketStatusHistory';
import { ticketCode } from '../ticketDisplay';
import { PhoneTicketChecklist } from './PhoneTicketChecklist';
import { PhoneTicketFacts } from './PhoneTicketFacts';
import { PhoneTicketNotes } from './PhoneTicketNotes';
import { PhoneTicketSummary } from './PhoneTicketSummary';
import type { NameOf } from './phoneTicketDisplay';

const SECTION_CLASS = 'flex flex-col gap-3 bg-surface px-4 py-3 empty:hidden';

interface PhoneTicketBodyProps {
  ticket: Ticket;
  userId?: string;
  isVerifier: boolean;
  needsMyDecision: boolean;
  canPostUpdates: boolean;
  teamName?: string;
  storeName?: string;
  categoryLine: string;
  nameOf: NameOf;
  onMove?: (to: TicketStatus) => void;
  onPreview: (url: string, group?: string[]) => void;
  /** Left out when there are none and none can be added. */
  photos: ReactNode;
}

/** A ticket read on a phone: full-width white sections on the page, one under the other. */
export const PhoneTicketBody = ({
  ticket, userId, isVerifier, needsMyDecision, canPostUpdates, teamName, storeName, categoryLine, nameOf, onMove, onPreview, photos,
}: PhoneTicketBodyProps) => {
  const running = !ticket.declinedAt && !ticket.awaitingHeadApproval;
  const working = running && ticket.status === 'IN_PROGRESS';
  return (
    <div className="flex flex-col gap-3 pb-3">
      <PhoneTicketSummary ticket={ticket} userId={userId} isVerifier={isVerifier} needsMyDecision={needsMyDecision} teamName={teamName} nameOf={nameOf} onMove={onMove} />

      <div className={SECTION_CLASS}><PhoneTicketNotes ticket={ticket} teamName={teamName} needsMyDecision={needsMyDecision} onPreview={onPreview} /></div>

      {ticket.checklists?.map((checklist) => <PhoneTicketChecklist key={checklist.id} checklist={checklist} ticketId={ticket.id} assigneeId={ticket.assigneeId} />)}

      {working && <div className={SECTION_CLASS}><ProgressUpdatesPanel ticket={ticket} canPost={canPostUpdates} onPreview={onPreview} viewerId={userId} /></div>}

      {photos && <div className={SECTION_CLASS}>{photos}</div>}

      <div className={SECTION_CLASS}>
        <TicketStatusHistory phone viewerId={userId} ticket={ticket} departmentName={teamName} hideWorkUpdates={working} handInId={ticketHandInOf(ticket)?.id} onPreview={onPreview} />
      </div>

      <section aria-label="Ticket details" className="bg-surface pl-4">
        <PhoneTicketFacts ticket={ticket} userId={userId} teamName={teamName} storeName={storeName} categoryLine={categoryLine} nameOf={nameOf} />
      </section>

      {running && <div className={SECTION_CLASS}><ItemScoreCard scoreAt={(now) => ticketScore(ticket, now)} noun="ticket" /></div>}
      <div className="px-4"><CodeChip code={ticketCode(ticket.id)} noun="ticket" /></div>
    </div>
  );
};
