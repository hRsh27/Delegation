import { CheckCircle2, ChevronRight, CircleDot, Hand, PauseCircle, Play, RotateCcw, Trash2, Undo2, type LucideIcon } from 'lucide-react';
import { ApprovalBar, DetailActions, type DetailAction } from '../../../components/detailActions';
import { useAuth } from '../../../context/AuthContext';
import { canClaim, isAwaitingClaim } from '../claim/ticketClaim';
import { useClaimTicket } from '../claim/useClaimTicket';
import { TicketVerificationActions } from './TicketVerificationActions';
import { ticketMoves, type TicketMove } from './ticketStatusModel';
import type { Ticket, TicketStatus, VerifyTicketPayload } from '../../../api/ticket';

interface TicketFooterProps {
  ticket: Ticket;
  canMove: boolean;
  isVerifier: boolean;
  canApprove: boolean;
  finalApproval: boolean;
  isVerifying: boolean;
  onVerify: (payload: VerifyTicketPayload) => void;
  onMove: (to: TicketStatus) => void;
  onSendAgain: (() => void) | null;
  onReopen: (() => void) | null;
  onWithdraw: (() => void) | null;
  isBusy: boolean;
}

const moveIcon = (from: TicketStatus, to: TicketStatus): LucideIcon => {
  if (from === 'CLOSED') return RotateCcw;
  if (from === 'PENDING_APPROVAL') return Undo2;
  if (to === 'IN_PROGRESS') return Play;
  if (to === 'ON_HOLD') return PauseCircle;
  return to === 'PENDING_APPROVAL' ? CheckCircle2 : CircleDot;
};

/** What this person can do next, and nothing else. */
export const TicketFooter = ({
  ticket, canMove, isVerifier, canApprove, finalApproval, isVerifying, onVerify, onMove, onSendAgain, onReopen, onWithdraw, isBusy,
}: TicketFooterProps) => {
  const { user } = useAuth();
  const { claim, isClaiming } = useClaimTicket(ticket);

  if (canApprove) {
    return (
      <ApprovalBar finalApproval={finalApproval}>
        <TicketVerificationActions
          ticketTitle={ticket.title}
          isPending={isVerifying}
          finalApproval={finalApproval}
          onApprove={() => onVerify({ action: 'APPROVE' })}
          onSendBack={(note) => onVerify({ action: 'REJECT', note })}
        />
      </ApprovalBar>
    );
  }

  const isWorker = !!user && ticket.assigneeId === user.id;
  const { next, others } = canMove ? ticketMoves(ticket.status, isVerifier) : { next: null, others: [] };
  const toAction = ({ to, label }: TicketMove, icon = moveIcon(ticket.status, to)): DetailAction => ({ label, icon, onClick: () => onMove(to) });

  const primary: DetailAction | null =
    isAwaitingClaim(ticket) && canClaim(user, ticket) ? { label: 'Claim it', icon: Hand, onClick: () => void claim() }
      : onSendAgain ? { label: 'Edit and send again', icon: RotateCcw, onClick: onSendAgain }
        : onReopen ? { label: 'Reopen ticket', icon: RotateCcw, onClick: onReopen }
          : next && isWorker ? toAction(next, ChevronRight)
            : null;

  return (
    <DetailActions
      primary={primary}
      others={[
        ...(next && !isWorker ? [toAction(next)] : []),
        ...others.map((move) => toAction(move)),
        ...(onSendAgain && onReopen ? [{ label: 'Reopen ticket', icon: RotateCcw, onClick: onReopen }] : []),
        ...(onWithdraw ? [{ label: 'Withdraw ticket', icon: Trash2, onClick: onWithdraw, destructive: true }] : []),
      ]}
      isBusy={isBusy || isClaiming}
    />
  );
};
