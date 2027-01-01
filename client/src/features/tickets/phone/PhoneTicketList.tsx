import { useMemo } from 'react';
import { Hand } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PriorityChip } from '../../../components/priorityChip';
import { HoldReasonLine } from '../../../components/workCard';
import { useAuth } from '../../../context/AuthContext';
import { haptic } from '../../../lib/haptics';
import { useSharedNow } from '../../../lib/useSharedNow';
import type { Ticket } from '../../../api/ticket';
import { useApprovers } from '../../checklist/useApprovalCover';
import { flushMove, useHeldStatuses, withHeldStatus } from '../../tasks/heldMoves';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow, PhoneListSection } from '../../tasks/phone/PhoneListRow';
import { ticketHoldOf } from '../detail/ticketStatusModel';
import { useClaimTicketMutation } from '../hook';
import { PRIORITY_CONFIG } from '../ticketDisplay';
import { TICKET_TURN_LABEL, groupTicketsByTurn, groupTicketsToClaim, type TicketRow, type TicketTurn } from '../ticketTurn';
import { useTicketStatusMove } from '../useTicketStatusMove';
import { openChecklistItems, phoneTicketLine, phoneTicketStatus, type NameOf } from './phoneTicketDisplay';
import { useTicketQuickMove } from './useTicketQuickMove';

interface RowProps extends TicketRow {
  now: number;
  userId?: string;
  nameOf: NameOf;
  teamName?: string;
  onOpen: (ticket: Ticket) => void;
  onAct: (ticket: Ticket, action: TicketTurn) => void;
}

const Row = ({ ticket, action, now, userId, nameOf, teamName, onOpen, onAct }: RowProps) => {
  const needsMyDecision = action === 'review';
  const status = phoneTicketStatus(ticket, needsMyDecision);
  const line = phoneTicketLine(ticket, { now, userId, nameOf, teamName, needsMyDecision });
  const open = ticket.status !== 'CLOSED' && !ticket.declinedAt;
  const urgent = open && (ticket.priority === 'HIGH' || ticket.priority === 'CRITICAL');
  return (
    <PhoneListRow
      id={ticket.id}
      title={ticket.title}
      avatar={<PhoneAvatar name={line.face} icon={Hand} status={status} />}
      onOpen={() => onOpen(ticket)}
      extra={<HoldReasonLine reason={ticketHoldOf(ticket)?.remark} />}
      action={action ? { label: TICKET_TURN_LABEL[action], onClick: () => onAct(ticket, action) } : undefined}
    >
      <span className="flex min-w-0 flex-wrap items-center gap-x-1.5">
        <span className="min-w-0 break-words">
          <span className="sr-only">{status.label}. </span>
          {line.who}
          {line.when && <> · <span className={cn('tabular-nums', line.late && 'font-semibold text-alert dark:text-danger')}>{line.when}</span></>}
        </span>
        {urgent && <PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} className="h-5 font-medium" />}
      </span>
    </PhoneListRow>
  );
};

interface PhoneTicketListProps {
  tickets: Ticket[];
  assigneeNames: Map<string, string>;
  departmentNames: Map<string, string>;
  /** The To claim tab: split by who gave the ticket instead. */
  toClaim: boolean;
  /** False while there are more pages, when a count would be too low. */
  complete: boolean;
  onOpen: (ticket: Ticket) => void;
}

/** Tickets on a phone, split by who has to act. The one button on a row is this person's next step. */
export const PhoneTicketList = ({ tickets, assigneeNames, departmentNames, toClaim, complete, onOpen }: PhoneTicketListProps) => {
  const { user } = useAuth();
  const approvers = useApprovers();
  const heldStatuses = useHeldStatuses();
  const quickMove = useTicketQuickMove();
  const claim = useClaimTicketMutation('Claimed, the time has started');
  const { requestMove, statusRemarkDialog } = useTicketStatusMove();
  const now = useSharedNow();
  const groups = useMemo(() => {
    const current = tickets.map((ticket) => withHeldStatus(ticket, heldStatuses));
    return (toClaim ? groupTicketsToClaim : groupTicketsByTurn)(current, user, approvers);
  }, [tickets, heldStatuses, toClaim, user, approvers]);

  const act = (ticket: Ticket, action: TicketTurn) => {
    if (action === 'start' || action === 'resume') quickMove(ticket);
    else if (action === 'claim') { haptic('tap'); if (!claim.isPending) claim.mutate({ id: ticket.id }); }
    else if (action === 'finish' && openChecklistItems(ticket).length === 0) { void flushMove(ticket.id); requestMove(ticket, 'PENDING_APPROVAL'); }
    else onOpen(ticket);
  };

  return (
    <div className="flex flex-col gap-4">
      {groups.map(({ title, rows }) => (
        <PhoneListSection key={title} title={title} count={complete ? rows.length : undefined}>
          {rows.map((row) => (
            <Row
              key={row.ticket.id}
              {...row}
              now={now}
              userId={user?.id}
              nameOf={(id) => assigneeNames.get(id)}
              teamName={row.ticket.departmentId ? departmentNames.get(row.ticket.departmentId) : undefined}
              onOpen={onOpen}
              onAct={act}
            />
          ))}
        </PhoneListSection>
      ))}
      {toClaim && <p className="px-1 text-sm text-text-muted">The first person to claim a ticket gets it. The time starts then.</p>}
      {statusRemarkDialog}
    </div>
  );
};
