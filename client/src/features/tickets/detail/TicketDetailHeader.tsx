import { ArrowRightLeft, Ban, History, Trash2 } from 'lucide-react';
import { StatusChip, type StatusChipStatus } from '../../../components';
import { DetailHeader } from '../../../components/detailHeader';
import { formatDayMonthYear } from '../../../lib/dateFormat';
import { getTicketStatusLabel } from '../../../lib/ticketStatusLabel';
import { ticketCode } from '../ticketDisplay';
import type { Ticket } from '../../../api/ticket';

interface TicketDetailHeaderProps {
  ticket: Ticket;
  raisedByName: string;
  onEdit?: () => void;
  onShowActivity: () => void;
  onMoveDepartment?: () => void;
  onDecline?: () => void;
  onDelete?: () => void;
  isBusy: boolean;
}

export const TicketDetailHeader = ({ ticket, raisedByName, onEdit, onShowActivity, onMoveDepartment, onDecline, onDelete, isBusy }: TicketDetailHeaderProps) => (
  <DetailHeader
    title={ticket.title}
    description={`Sent by ${raisedByName}, ${formatDayMonthYear(new Date(ticket.createdAt))}`}
    noun="ticket"
    code={ticketCode(ticket.id)}
    status={(
      <StatusChip
        status={(ticket.declinedAt ? 'declined' : ticket.status.toLowerCase()) as StatusChipStatus}
        label={ticket.declinedAt ? 'Declined' : getTicketStatusLabel(ticket.status)}
      />
    )}
    onEdit={onEdit}
    isBusy={isBusy}
    menu={[
      { label: 'Activity and change log', icon: History, onClick: onShowActivity },
      ...(onMoveDepartment ? [{ label: ticket.departmentId ? 'Move to another department' : 'Choose a department', icon: ArrowRightLeft, onClick: onMoveDepartment }] : []),
      ...(onDecline ? [{ label: 'Decline ticket', icon: Ban, variant: 'destructive' as const, separatorBefore: true, onClick: onDecline }] : []),
      ...(onDelete ? [{ label: 'Delete ticket', icon: Trash2, variant: 'destructive' as const, separatorBefore: !onDecline, onClick: onDelete }] : []),
    ]}
  />
);
