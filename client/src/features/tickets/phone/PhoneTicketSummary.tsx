import { Hand, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Ticket, TicketStatus } from '../../../api/ticket';
import type { DropdownAction } from '../../../components/dropdown';
import { getStatusChipMeta, type StatusChipStatus } from '../../../components/statusChip';
import { useSharedNow } from '../../../lib/useSharedNow';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneSteps } from '../../tasks/phone/PhoneSteps';
import { PhoneStatusMenu } from '../../tasks/phone/PhoneStatusButton';
import { isClaimable } from '../claim/ticketClaim';
import { TicketDescription } from '../detail/TicketDescription';
import { ticketMoves } from '../detail/ticketStatusModel';
import { TICKET_STEPS, phoneTicketHeadline, phoneTicketStatus, ticketStepAt, type NameOf } from './phoneTicketDisplay';

interface PhoneTicketSummaryProps {
  ticket: Ticket;
  userId?: string;
  isVerifier: boolean;
  needsMyDecision: boolean;
  teamName?: string;
  nameOf: NameOf;
  /** Without it the status is only read. */
  onMove?: (to: TicketStatus) => void;
}

const MENU_ORDER: readonly TicketStatus[] = ['IN_PROGRESS', 'ON_HOLD', 'PENDING_APPROVAL', 'OPEN'];

const statusItems = (ticket: Ticket, isVerifier: boolean, onMove: (to: TicketStatus) => void): DropdownAction[] => {
  const { next, others } = ticketMoves(ticket.status, isVerifier);
  const reachable = [next, ...others].flatMap((move) => move?.to ?? []);
  const item = (status: TicketStatus) => {
    const { icon, tone } = getStatusChipMeta(status.toLowerCase() as StatusChipStatus);
    return { icon, tone, label: phoneTicketStatus({ ...ticket, status }).label, onClick: () => onMove(status) };
  };
  return [
    { ...item(ticket.status), hint: 'Now', disabled: true },
    ...MENU_ORDER.filter((status) => reachable.includes(status)).map((status) => (
      status === 'OPEN' ? { ...item(status), label: 'Back to Open', hint: 'Only admin and PC see this' } : item(status)
    )),
  ];
};

/** The first thing on a ticket: where it is, what is wrong, who has it and by when. */
export const PhoneTicketSummary = ({ ticket, userId, isVerifier, needsMyDecision, teamName, nameOf, onMove }: PhoneTicketSummaryProps) => {
  const line = phoneTicketHeadline(ticket, { now: useSharedNow(), userId, nameOf, teamName, needsMyDecision });
  const claimable = isClaimable(ticket);
  const status = phoneTicketStatus(ticket, needsMyDecision);
  const at = ticketStepAt(ticket);
  return (
    <section aria-label="Summary" className="flex flex-col gap-3 bg-surface px-4 pt-1 pb-4">
      <div className="flex flex-col gap-1.5">
        <PhoneStatusMenu plain status={claimable ? { ...status, label: 'Open to claim' } : status} items={onMove ? statusItems(ticket, isVerifier, onMove) : []} />
        <h2 className="t-title font-display font-bold break-words text-text select-text">{ticket.title}</h2>
        {ticket.description?.trim() && <TicketDescription description={ticket.description} />}
      </div>

      <div className="flex items-center gap-2 text-sm">
        <PhoneAvatar size="sm" name={line.face} icon={claimable ? Hand : UserRound} />
        <span className="min-w-0 flex-1 truncate text-text-secondary">{line.who}</span>
        {line.when && <span className={cn('shrink-0 font-semibold tabular-nums', line.late ? 'text-alert dark:text-danger' : 'text-text')}>{line.when}</span>}
      </div>

      {at >= 0 && <PhoneSteps steps={TICKET_STEPS} at={at} />}
    </section>
  );
};
