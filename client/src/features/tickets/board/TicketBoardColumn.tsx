import { memo, useMemo, useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { Inbox } from 'lucide-react';
import { EmptyState } from '../../../components';
import { BoardCardSlot, BoardColumn } from '../../../components/boardColumn';
import { getStatusChipMeta, type StatusChipStatus } from '../../../components/statusChip';
import { STATUS_CONFIG, formatDueLabel } from '../ticketDisplay';
import type { Ticket } from '../../../api/ticket';
import { DraggableTicketCard } from './DraggableTicketCard';

export interface TicketBoardColumnProps {
  status: Ticket['status'];
  tickets: Ticket[];
  fillsRow: boolean;
  onOpen: (ticket: Ticket) => void;
  departmentNames?: Map<string, string>;
}

const CLOSED_WINDOW_MS = 14 * 86_400_000;

export const TicketBoardColumn = memo(({ status, tickets, fillsRow, onOpen, departmentNames }: TicketBoardColumnProps) => {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  const StatusIcon = getStatusChipMeta(status.toLowerCase() as StatusChipStatus).icon;
  const [showOlder, setShowOlder] = useState(false);
  const visible = useMemo(() => {
    if (status !== 'CLOSED' || showOlder) return tickets;
    const cutoff = Date.now() - CLOSED_WINDOW_MS;
    return tickets.filter((t) => new Date(t.closedAt ?? t.updatedAt).getTime() >= cutoff);
  }, [status, showOlder, tickets]);
  const hiddenCount = tickets.length - visible.length;

  return (
    <BoardColumn
      nodeRef={setNodeRef}
      label={STATUS_CONFIG[status].label}
      noun="ticket"
      count={tickets.length}
      overdueCount={tickets.filter((ticket) => formatDueLabel(ticket)?.overdue).length}
      icon={<StatusIcon size={16} strokeWidth={2.5} />}
      isOver={isOver}
      fillsRow={fillsRow}
    >
      <div className="flex flex-col gap-2 flex-1 min-h-36">
        {tickets.length === 0 && <EmptyState size="compact" icon={Inbox} title="No tickets here" />}
        {visible.map((ticket) => (
          <BoardCardSlot key={ticket.id} cardId={ticket.id} columnKey={status} order={visible}>
            <DraggableTicketCard
              ticket={ticket}
              onOpen={onOpen}
              departmentName={ticket.departmentId ? departmentNames?.get(ticket.departmentId) : undefined}
            />
          </BoardCardSlot>
        ))}
        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowOlder(true)}
            className="h-10 pointer-coarse:h-11 rounded-md t-meta font-semibold text-text-muted hover:text-text hover:bg-surface-hover transition-all duration-200 ease-in-out cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
          >
            Show {hiddenCount} older closed
          </button>
        )}
      </div>
    </BoardColumn>
  );
});
