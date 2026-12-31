import { useRef } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { TicketBoardCard } from '../card/TicketBoardCard';
import { DRAG_SLOP_PX } from '../../../lib/dragSlop';
import type { Ticket } from '../../../api/ticket';
import { useAuth } from '../../../context/AuthContext';
import { canChangeTicket } from '../ticketPermissions';

export interface DraggableTicketCardProps {
  ticket: Ticket;
  onOpen: (ticket: Ticket) => void;
  departmentName?: string;
}

export const DraggableTicketCard = ({ ticket, onOpen, departmentName }: DraggableTicketCardProps) => {
  const { user } = useAuth();
  const movable = canChangeTicket(user, ticket) && !ticket.awaitingHeadApproval;
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: ticket.id, disabled: !movable });
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);

  return (
    <div
      ref={setNodeRef}
      data-board-card={ticket.id}
      {...attributes}
      {...listeners}
      onPointerDownCapture={(e) => { pressOrigin.current = { x: e.clientX, y: e.clientY }; }}
      onClickCapture={(e) => {
        const origin = pressOrigin.current;
        pressOrigin.current = null;
        if (!origin) return;
        if (Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > DRAG_SLOP_PX) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className={`touch-manipulation rounded-2xl transition-opacity duration-200 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-500/30 ${
        isDragging ? 'opacity-40 cursor-grabbing' : movable ? 'cursor-grab' : ''
      }`}
    >
      <TicketBoardCard ticket={ticket} onOpen={onOpen} departmentName={departmentName} />
    </div>
  );
};
