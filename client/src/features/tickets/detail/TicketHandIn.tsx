import { HandInNote } from '../../../components/detailLines';
import type { Ticket } from '../../../api/ticket';
import { StatusPhotos } from './StatusPhotos';
import { ticketHandInOf } from './ticketStatusModel';

interface TicketHandInProps {
  ticket: Ticket;
  onPreview: (url: string, group?: string[]) => void;
}

export const TicketHandIn = ({ ticket, onPreview }: TicketHandInProps) => {
  const handIn = ticketHandInOf(ticket);
  if (!handIn) return null;
  const askedEarlier = ticket.status === 'PENDING_APPROVAL' && !ticket.hodApprovedAt ? ticket.verificationNote : null;
  return (
    <HandInNote by={handIn.changedByUser?.firstName} at={handIn.createdAt} note={handIn.remark} askedEarlier={askedEarlier}>
      <StatusPhotos photos={handIn.photos} noun="proof photo" onPreview={onPreview} />
    </HandInNote>
  );
};
