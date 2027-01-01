import { cn } from '@/lib/utils';
import type { Ticket } from '../../../api/ticket';
import { PriorityChip } from '../../../components/priorityChip';
import { TagChip } from '../../../components/tagChip';
import { formatDayTime } from '../../../lib/dateFormat';
import { useSharedNow } from '../../../lib/useSharedNow';
import { PhoneFact } from '../../tasks/phone/PhoneFact';
import { formatTatSpan, ticketTatStages } from '../claim/tatStages';
import { isAwaitingClaim } from '../claim/ticketClaim';
import { PRIORITY_CONFIG, ticketTat } from '../ticketDisplay';
import { assigneeNameOf, personName, raiserNameOf, type NameOf } from './phoneTicketDisplay';

interface PhoneTicketFactsProps {
  ticket: Ticket;
  userId?: string;
  teamName?: string;
  storeName?: string;
  categoryLine: string;
  nameOf: NameOf;
}

const noDue = (ticket: Ticket) => {
  if (ticket.declinedAt) return 'No due time';
  if (ticket.awaitingHeadApproval) return 'Not set yet';
  return isAwaitingClaim(ticket) ? 'Starts when claimed' : 'No due time';
};

export const PhoneTicketFacts = ({ ticket, userId, teamName, storeName, categoryLine, nameOf }: PhoneTicketFactsProps) => {
  const now = useSharedNow();
  const late = !ticket.declinedAt && ticketTat(ticket, now).state === 'late';
  const total = ticketTatStages(ticket, now).find((s) => s.key === 'total');
  const showTime = !ticket.declinedAt && !ticket.awaitingHeadApproval && total?.ms != null;
  return (
    <dl>
      <PhoneFact label="Assigned to">{ticket.assigneeId === userId && userId ? 'You' : assigneeNameOf(ticket, nameOf) ?? (ticket.declinedAt ? 'Nobody' : 'Nobody yet')}</PhoneFact>
      <PhoneFact label="Due">
        <span className={cn('tabular-nums', late && 'text-alert dark:text-danger')}>{ticket.tatDueAt ? formatDayTime(new Date(ticket.tatDueAt)) : noDue(ticket)}</span>
      </PhoneFact>
      <PhoneFact label="Priority"><PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} /></PhoneFact>
      {categoryLine && <PhoneFact label="Category">{categoryLine}</PhoneFact>}
      {teamName && <PhoneFact label="Team">{teamName}</PhoneFact>}
      {storeName && <PhoneFact label="Store">{storeName}</PhoneFact>}
      <PhoneFact label="Sent by">{ticket.userId === userId ? 'You' : raiserNameOf(ticket, nameOf) ?? 'Someone'}</PhoneFact>
      {ticket.reviewers.length > 0 && <PhoneFact label="Reviewers">{ticket.reviewers.map((r) => personName(r)).join(', ')}</PhoneFact>}
      {showTime && <PhoneFact label="Time taken"><span className="tabular-nums">{formatTatSpan(total.ms ?? 0)}{total.running && ' so far'}</span></PhoneFact>}
      {!!ticket.tags?.length && <PhoneFact label="Labels">{ticket.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)}</PhoneFact>}
    </dl>
  );
};
