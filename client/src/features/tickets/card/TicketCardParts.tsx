import type { SyntheticEvent } from 'react';
import { AlarmClock, CalendarDays, Hand, User } from 'lucide-react';
import { IconChip } from '../../../components/iconChip';
import { StatusChip, type StatusChipStatus } from '../../../components/statusChip';
import { TatChip } from '../../../components/tatChip';
import { DeclinedNote } from '../../../components/workCard';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { avatarColorClass } from '../../../lib/avatarColors';
import { getInitials } from '../../../lib/getInitials';
import { latestRemarkOf } from '../../../lib/ticketProgress';
import { getTicketStatusLabel } from '../../../lib/ticketStatusLabel';
import { useSharedNow } from '../../../lib/useSharedNow';
import { CardClaimAction } from '../claim/CardClaimAction';
import { isAwaitingAssigneeClaim, isClaimable, tatText } from '../claim/ticketClaim';
import { formatDueLabel, ticketTat } from '../ticketDisplay';
import type { Ticket } from '../../../api/ticket';

interface TicketProps {
  ticket: Ticket;
}

export const TicketCardStatus = ({ ticket }: TicketProps) => {
  const status = (ticket.declinedAt ? 'declined' : ticket.status.toLowerCase()) as StatusChipStatus;
  const chip = <StatusChip status={status} label={ticket.declinedAt ? 'Declined' : getTicketStatusLabel(ticket.status)} />;
  const holdRemark = ticket.status === 'ON_HOLD'
    ? ticket.statusUpdates?.find((update) => update.toStatus === 'ON_HOLD')?.remark
    : null;
  if (!holdRemark) return chip;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex min-w-0 max-w-full cursor-help">{chip}</span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[220px] whitespace-normal text-left">{holdRemark}</TooltipContent>
    </Tooltip>
  );
};

export const TicketCardClaimChips = ({ ticket }: TicketProps) => {
  const time = tatText(ticket.tatHours);
  return (
    <>
      {isClaimable(ticket) && (
        <IconChip icon={Hand} tone="bg-primary-600" label={time ? `To claim, ${time}` : 'To claim'} title="Anyone in this department can claim it. The clock starts at claim." />
      )}
      {isAwaitingAssigneeClaim(ticket) && (
        <IconChip
          icon={Hand}
          tone="bg-warning"
          label={`${ticket.assignee?.firstName ?? 'Assignee'} to claim`}
          labelClassName="text-warning"
          title="Given by the department head. Their clock starts when they claim it."
        />
      )}
    </>
  );
};

const DUE_LOOK = {
  overdue: { icon: AlarmClock, tone: 'bg-danger', frame: 'border-danger/30', text: 'text-danger', title: 'Overdue' },
  today: { icon: CalendarDays, tone: 'bg-warning', frame: undefined, text: 'text-warning', title: 'Due today' },
  later: { icon: CalendarDays, tone: 'bg-primary-700', frame: undefined, text: undefined, title: 'Due date' },
};

export const TicketCardTime = ({ ticket }: TicketProps) => {
  const now = useSharedNow();
  const due = formatDueLabel(ticket);
  const look = DUE_LOOK[due?.overdue ? 'overdue' : due?.today ? 'today' : 'later'];
  return (
    <>
      {due && <IconChip icon={look.icon} tone={look.tone} label={due.text} title={look.title} className={look.frame} labelClassName={look.text} />}
      <TatChip tat={ticketTat(ticket, now)} compact hideNone />
    </>
  );
};

export const TicketCardNote = ({ ticket, oneLine = false }: TicketProps & { oneLine?: boolean }) => {
  if (ticket.declinedAt && ticket.declineReason) {
    return <DeclinedNote reason={ticket.declineReason} by={ticket.decliner?.firstName} oneLine={oneLine} />;
  }
  const remark = latestRemarkOf(ticket);
  if (!remark) return null;
  return (
    <p className={cn('t-meta leading-snug text-text-secondary', oneLine ? 'line-clamp-1 break-all' : 'line-clamp-2 break-words')} title={`${remark.label} by ${remark.by}, ${remark.ago}: ${remark.text}`}>
      <span className="font-semibold">{remark.label} by {remark.by}:</span> {remark.text}
    </p>
  );
};

const AVATAR_SIZE = { sm: 'size-6', md: 'size-7' };

export const TicketCardAvatar = ({ name, size }: { name: string | null; size: keyof typeof AVATAR_SIZE }) => (
  <span
    title={name ? `Assigned to ${name}` : 'Nobody yet'}
    className={cn(
      'flex shrink-0 items-center justify-center rounded-full t-meta font-bold ring-2 ring-surface',
      AVATAR_SIZE[size],
      name ? cn('text-white', avatarColorClass(name)) : 'bg-surface-hover text-text-light',
    )}
  >
    {name ? getInitials(name) : <User size={13} strokeWidth={2.5} aria-hidden="true" />}
  </span>
);

const stop = (event: SyntheticEvent) => event.stopPropagation();

export const TicketCardClaim = ({ ticket, departmentName }: TicketProps & { departmentName?: string }) => (
  <span role="presentation" className="shrink-0 empty:hidden" onClick={stop} onKeyDown={stop} onMouseDown={stop} onTouchStart={stop}>
    <CardClaimAction ticket={ticket} departmentName={departmentName} />
  </span>
);
