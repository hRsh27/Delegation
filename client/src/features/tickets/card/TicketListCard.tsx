import { memo } from 'react';
import { Clock3 } from 'lucide-react';
import { activateOnKey } from '../../../components/dataTable';
import { DepartmentChip } from '../../../components/departmentChip';
import { PriorityChip } from '../../../components/priorityChip';
import { TagChip } from '../../../components/tagChip';
import { CardProgress, WORK_CARD_CLASS, WORK_NUMBER_CLASS, WORK_TITLE_CLASS, workNumber } from '../../../components/workCard';
import { getChecklistProgress } from '../../../lib/checklistProgress';
import { usePrefetchTicket } from '../hook';
import { PRIORITY_CONFIG, formatAge, ticketCategoryText } from '../ticketDisplay';
import { TicketFlowChips } from '../TicketFlowChips';
import { TicketCardAvatar, TicketCardClaim, TicketCardClaimChips, TicketCardNote, TicketCardStatus, TicketCardTime } from './TicketCardParts';
import type { Ticket } from '../../../api/ticket';

interface TicketListCardProps {
  ticket: Ticket;
  index: number;
  onOpen: (ticket: Ticket) => void;
  departmentName?: string;
  hideAssignee?: boolean;
}

const TicketListCardComponent = ({ ticket, index, onOpen, departmentName, hideAssignee = false }: TicketListCardProps) => {
  const { totalItems, doneItems, progress } = getChecklistProgress(ticket.checklists);
  const prefetchHandlers = usePrefetchTicket(ticket.id);
  const meta = [ticketCategoryText(ticket), departmentName].filter(Boolean);
  const extraTags = ticket.tags.length - 2;

  return (
    <div
      role="button"
      tabIndex={0}
      {...prefetchHandlers}
      onClick={() => onOpen(ticket)}
      onKeyDown={activateOnKey(() => onOpen(ticket))}
      className={WORK_CARD_CLASS}
    >
      <div className="flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-1.5 min-w-0 min-h-6">
          <span className={WORK_NUMBER_CLASS} title={`Number ${index + 1}`}>{workNumber(index)}</span>
          <span
            className="inline-flex shrink-0 items-center gap-1 t-meta font-medium tabular-nums text-text-muted"
            title={`Sent ${new Date(ticket.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`}
          >
            <Clock3 className="size-3" aria-hidden="true" />
            {formatAge(ticket.createdAt)}
          </span>
          {!hideAssignee && (
            <span className="ml-auto flex shrink-0">
              <TicketCardAvatar name={ticket.assignee?.firstName ?? null} size="sm" />
            </span>
          )}
        </div>
        <span className={WORK_TITLE_CLASS}>{ticket.title}</span>
        {meta.length > 0 && (
          <span className="flex min-w-0 t-meta font-medium text-text-muted">
            <span className="min-w-0 truncate">{meta[0]}</span>
            {meta[1] && <span className="min-w-0 truncate sm:hidden">, {meta[1]}</span>}
          </span>
        )}
        <TicketCardNote ticket={ticket} oneLine />
      </div>

      <div className="flex items-center gap-1.5 flex-wrap mt-auto">
        <TicketCardStatus ticket={ticket} />
        <PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} />
        {departmentName && <DepartmentChip name={departmentName} className="hidden sm:inline-flex" />}
        <TicketFlowChips ticket={ticket} />
        <TicketCardClaimChips ticket={ticket} />
        <TicketCardTime ticket={ticket} />
        {ticket.tags.slice(0, 2).map((tag) => <TagChip key={tag.id} tag={tag} className="hidden sm:inline-flex" />)}
        {extraTags > 0 && (
          <span className="hidden sm:inline t-meta font-semibold text-text-muted tabular-nums" title={ticket.tags.map((tag) => tag.name).join(', ')}>
            +{extraTags}
          </span>
        )}
        {progress !== null && <CardProgress percent={progress} title={`Checklist ${doneItems} of ${totalItems}`} />}
        <TicketCardClaim ticket={ticket} departmentName={departmentName} />
      </div>
    </div>
  );
};

export const TicketListCard = memo(TicketListCardComponent);
