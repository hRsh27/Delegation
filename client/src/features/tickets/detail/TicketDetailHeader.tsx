import { ArrowRightLeft, Ban, Copy, History, ListChecks, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { StatusChip, type StatusChipStatus } from '../../../components';
import { DetailHeader } from '../../../components/detailHeader';
import { formatDayMonthYear } from '../../../lib/dateFormat';
import { getTicketStatusLabel } from '../../../lib/ticketStatusLabel';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneTaskHeader } from '../../tasks/phone/PhoneTaskHeader';
import { ticketCode } from '../ticketDisplay';
import type { Ticket } from '../../../api/ticket';

interface TicketDetailHeaderProps {
  ticket: Ticket;
  raisedByName: string;
  onEdit?: () => void;
  onShowActivity: () => void;
  /** Only offered on a phone, where the checklist section has no button for it. */
  onAddChecklist?: () => void;
  onMoveDepartment?: () => void;
  onDecline?: () => void;
  onDelete?: () => void;
  isBusy: boolean;
}

const copyCode = (code: string) => {
  navigator.clipboard.writeText(code).then(
    () => toast.success(`Copied ${code}`),
    () => toast.error("Couldn't copy the number"),
  );
};

export const TicketDetailHeader = ({ ticket, raisedByName, onEdit, onShowActivity, onAddChecklist, onMoveDepartment, onDecline, onDelete, isBusy }: TicketDetailHeaderProps) => {
  const isPhone = useIsPhone();
  const code = ticketCode(ticket.id);
  const description = `Sent by ${raisedByName}, ${formatDayMonthYear(new Date(ticket.createdAt))}`;
  if (isPhone) {
    return (
      <PhoneTaskHeader
        noun="Ticket"
        code={code}
        title={ticket.title}
        description={description}
        onEdit={onEdit}
        isBusy={isBusy}
        menu={[
          { label: 'Activity log', icon: History, onClick: onShowActivity },
          ...(onAddChecklist ? [{ label: 'Add a checklist', icon: ListChecks, onClick: onAddChecklist }] : []),
          ...(onMoveDepartment ? [{ label: ticket.departmentId ? 'Move to another team' : 'Choose a team', icon: ArrowRightLeft, onClick: onMoveDepartment }] : []),
          { label: 'Copy ticket number', icon: Copy, onClick: () => copyCode(code) },
          ...(onDecline ? [{ label: 'Decline ticket', icon: Ban, variant: 'destructive' as const, onClick: onDecline }] : []),
          ...(onDelete ? [{ label: 'Delete ticket', icon: Trash2, variant: 'destructive' as const, onClick: onDelete }] : []),
        ]}
      />
    );
  }
  return (
  <DetailHeader
    title={ticket.title}
    description={description}
    noun="ticket"
    code={code}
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
};
