import { memo, type KeyboardEvent } from 'react';
import { CalendarDays } from 'lucide-react';
import { DepartmentChip } from '../../../components/departmentChip';
import { PriorityChip } from '../../../components/priorityChip';
import { ChecklistProgressBar } from '../../../components/progress';
import { TagChip } from '../../../components/tagChip';
import { TatChip } from '../../../components/tatChip';
import { WORK_BOARD_CARD_CLASS, WORK_TITLE_CLASS } from '../../../components/workCard';
import { cn } from '@/lib/utils';
import { getChecklistProgress } from '../../../lib/checklistProgress';
import { useSharedNow } from '../../../lib/useSharedNow';
import { isClaimable } from '../claim/ticketClaim';
import { usePrefetchTicket } from '../hook';
import { PRIORITY_CONFIG, formatAge, formatDueLabel, ticketCategoryText, ticketTat } from '../ticketDisplay';
import { TicketFlowChips } from '../TicketFlowChips';
import { TicketCardAvatar, TicketCardClaim, TicketCardClaimChips, TicketCardNote, TicketCardStatus } from './TicketCardParts';
import type { Ticket } from '../../../api/ticket';

interface TicketBoardCardProps {
  ticket: Ticket;
  onOpen: (ticket: Ticket) => void;
  departmentName?: string;
}

const CELL_LABEL = 't-meta font-display font-medium text-text-muted';

const TicketBoardCardComponent = ({ ticket, onOpen, departmentName }: TicketBoardCardProps) => {
  const { totalItems, doneItems } = getChecklistProgress(ticket.checklists);
  const prefetchHandlers = usePrefetchTicket(ticket.id);
  const tat = ticketTat(ticket, useSharedNow());
  const due = formatDueLabel(ticket);
  const dueTone = due?.overdue ? 'text-danger' : due?.today ? 'text-warning' : 'text-text';
  const category = ticketCategoryText(ticket);
  const assigneeName = ticket.assignee?.firstName ?? null;

  const openOnKey = (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    event.stopPropagation();
    onOpen(ticket);
  };

  return (
    <div role="button" tabIndex={0} {...prefetchHandlers} onClick={() => onOpen(ticket)} onKeyDown={openOnKey} className={WORK_BOARD_CARD_CLASS}>
      <div className="flex min-w-0 flex-col gap-1">
        <h4 className={WORK_TITLE_CLASS}>{ticket.title}</h4>
        {category && <p className="t-meta font-medium text-text-muted line-clamp-1 break-words">{category}</p>}
      </div>

      <ChecklistProgressBar done={doneItems} total={totalItems} />
      <TicketCardNote ticket={ticket} />

      <div className="flex flex-wrap items-center gap-1.5">
        <TicketFlowChips ticket={ticket} />
        <TicketCardClaimChips ticket={ticket} />
        {departmentName && <DepartmentChip name={departmentName} />}
        <PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} />
        <TatChip tat={tat} compact hideNone />
        {ticket.tags.slice(0, 1).map((tag) => <TagChip key={tag.id} tag={tag} className="hidden xl:inline-flex" />)}
        {ticket.tags.length > 1 && (
          <span className="hidden xl:inline t-meta font-semibold tabular-nums text-text-muted" title={ticket.tags.map((tag) => tag.name).join(', ')}>
            +{ticket.tags.length - 1}
          </span>
        )}
      </div>

      <div className={cn('grid gap-2', due && 'grid-cols-[auto_minmax(0,1fr)] gap-x-4')}>
        <div className="min-w-0 flex flex-col gap-1">
          <span className={CELL_LABEL}>Sent</span>
          <span className="t-meta font-display font-semibold tabular-nums text-text" title={new Date(ticket.createdAt).toLocaleString()}>
            {formatAge(ticket.createdAt)}
          </span>
        </div>
        {due && (
          <div className="min-w-0 flex flex-col gap-1">
            <span className={CELL_LABEL}>Due</span>
            <span className={cn('flex min-w-0 items-center gap-1.5 t-meta font-display font-semibold', dueTone)}>
              <CalendarDays size={14} strokeWidth={2.25} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 break-words" title={due.text}>{due.text.replace(/^Due /, '').replace(/^./, (c) => c.toUpperCase())}</span>
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 sm:pt-2.5 border-t border-border/50 dark:border-white/[0.06]">
        <div className="flex items-center gap-1.5 min-w-0">
          <TicketCardAvatar name={assigneeName} size="md" />
          <span className={cn('t-meta font-semibold truncate', assigneeName ? 'text-text-secondary' : 'text-text-light')}>
            {assigneeName ?? (isClaimable(ticket) ? 'Open to claim' : 'Nobody yet')}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {(ticket.declinedAt || ticket.status === 'ON_HOLD') && <TicketCardStatus ticket={ticket} />}
          <TicketCardClaim ticket={ticket} departmentName={departmentName} />
        </div>
      </div>
    </div>
  );
};

export const TicketBoardCard = memo(TicketBoardCardComponent);
