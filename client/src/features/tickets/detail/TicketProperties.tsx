import { Building2, CalendarDays, Flag, Hourglass, Layers, ShieldCheck, Store as StoreIcon, Tag as TagIcon, UserRound, UserRoundPen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DETAIL_ASIDE_CLASS } from '../../../components/detailLayout';
import { DETAIL_LINE_EMPTY, DETAIL_LINE_VALUE, DetailLine, DetailLines, DetailPerson } from '../../../components/detailLines';
import { ItemScoreCard } from '../../../components/itemScoreCard/ItemScoreCard';
import { PriorityChip } from '../../../components/priorityChip';
import { TagChip } from '../../../components/tagChip';
import { TatChip } from '../../../components/tatChip';
import { formatDayTime } from '../../../lib/dateFormat';
import { ticketScore } from '../../../lib/itemScore';
import { useSharedNow } from '../../../lib/useSharedNow';
import { formatTatSpan, ticketTatStages } from '../claim/tatStages';
import { isClaimable } from '../claim/ticketClaim';
import { PRIORITY_CONFIG, ticketTat } from '../ticketDisplay';
import type { Ticket } from '../../../api/ticket';

interface TicketPropertiesProps {
  ticket: Ticket;
  raisedByName: string;
  departmentName?: string;
  storeName?: string;
  categoryLine: string;
  /** Opens the fields so a person can be chosen. Left out when this viewer may not choose. */
  onAssign?: () => void;
}

const DueLine = ({ ticket }: { ticket: Ticket }) => {
  const tat = ticketTat(ticket, useSharedNow());
  return (
    <DetailLine label="Due" icon={CalendarDays}>
      {ticket.tatDueAt
        ? <span className={cn(DETAIL_LINE_VALUE, 'tabular-nums', tat.state === 'late' && 'text-danger')}>{formatDayTime(new Date(ticket.tatDueAt))}</span>
        : <span className={DETAIL_LINE_EMPTY}>No due time</span>}
      <TatChip tat={tat} compact hideNone />
    </DetailLine>
  );
};

/** One line for the whole clock. The two parts are named only once there is more than one. */
const TimeTakenLine = ({ ticket }: { ticket: Ticket }) => {
  const stages = ticketTatStages(ticket, useSharedNow());
  const total = stages.find((s) => s.key === 'total');
  if (!total || total.ms === null) return null;
  const parts = stages.filter((s) => s.key !== 'total' && s.ms !== null).map((s) => `${formatTatSpan(s.ms ?? 0)} ${s.label.toLowerCase()}`);
  return (
    <DetailLine label="Time taken" icon={Hourglass}>
      <span className="flex flex-col items-end">
        <span className={cn(DETAIL_LINE_VALUE, 'tabular-nums')}>{formatTatSpan(total.ms)}{total.running && ' so far'}</span>
        {parts.length > 0 && <span className="t-meta tabular-nums text-text-muted">{parts.join(', ')}</span>}
      </span>
    </DetailLine>
  );
};

/** Reads as a short list. The pencil turns the sheet into fields. */
export const TicketProperties = ({ ticket, raisedByName, departmentName, storeName, categoryLine, onAssign }: TicketPropertiesProps) => {
  const name = ticket.assignee?.firstName;
  return (
    <aside aria-label="Ticket details" className={DETAIL_ASIDE_CLASS}>
      <DetailLines>
        <DetailLine label="Assigned to" icon={UserRound}>
          {name ? <DetailPerson name={name} /> : <span className={DETAIL_LINE_EMPTY}>{isClaimable(ticket) ? 'Open to claim' : 'Nobody yet'}</span>}
          {!name && onAssign && (
            <button
              type="button"
              onClick={onAssign}
              className="-my-1.5 -mr-2 inline-flex h-9 cursor-pointer items-center rounded-lg px-2 t-meta font-display font-semibold text-primary-700 outline-none transition-colors duration-150 hover:bg-primary-500/10 focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300 pointer-coarse:h-11"
            >
              Choose
            </button>
          )}
        </DetailLine>
        <DueLine ticket={ticket} />
        <DetailLine label="Priority" icon={Flag}><PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} /></DetailLine>
        {departmentName && <DetailLine label="Team" icon={Building2}><span className={DETAIL_LINE_VALUE}>{departmentName}</span></DetailLine>}
        {storeName && <DetailLine label="Store" icon={StoreIcon}><span className={DETAIL_LINE_VALUE}>{storeName}</span></DetailLine>}
        {categoryLine && <DetailLine label="Category" icon={Layers}><span className={DETAIL_LINE_VALUE}>{categoryLine}</span></DetailLine>}
        <DetailLine label="Sent by" icon={UserRoundPen}><span className={DETAIL_LINE_VALUE}>{raisedByName}</span></DetailLine>
        {ticket.reviewers.length > 0 && (
          <DetailLine label="Reviewers" icon={ShieldCheck}>
            <span className={DETAIL_LINE_VALUE}>{ticket.reviewers.map((r) => `${r.firstName}${r.lastName ? ` ${r.lastName}` : ''}`).join(', ')}</span>
          </DetailLine>
        )}
        <TimeTakenLine ticket={ticket} />
        {!!ticket.tags?.length && <DetailLine label="Labels" icon={TagIcon}>{ticket.tags.map((tag) => <TagChip key={tag.id} tag={tag} />)}</DetailLine>}
      </DetailLines>
      {!ticket.declinedAt && !ticket.awaitingHeadApproval && <ItemScoreCard scoreAt={(now) => ticketScore(ticket, now)} noun="ticket" />}
    </aside>
  );
};
