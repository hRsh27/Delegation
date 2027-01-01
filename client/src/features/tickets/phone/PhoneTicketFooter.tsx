import type { ReactNode } from 'react';
import { Ban, Check, Hand, PauseCircle, Play, RotateCcw, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Ticket, TicketStatus, VerifyTicketPayload } from '../../../api/ticket';
import { Button } from '../../../components';
import { DecisionButtons } from '../../../components/detailActions';
import { DETAIL_FOOTER_CLASS } from '../../../components/detailLayout';
import { useAuth } from '../../../context/AuthContext';
import { haptic } from '../../../lib/haptics';
import { canClaim, isAwaitingAssigneeClaim, isAwaitingClaim } from '../claim/ticketClaim';
import { HAND_IN_LABEL } from '../detail/detailConstants';
import { TicketVerificationActions } from '../detail/TicketVerificationActions';
import { useClaimTicketMutation } from '../hook';

export interface PhoneTicketFooterProps {
  ticket: Ticket;
  canMove: boolean;
  isVerifier: boolean;
  needsMyDecision: boolean;
  canApprove: boolean;
  finalApproval: boolean;
  isVerifying: boolean;
  onVerify: (payload: VerifyTicketPayload) => void;
  onMove: (to: TicketStatus) => void;
  onApproveNew: () => void;
  onDecline: () => void;
  onSendAgain: (() => void) | null;
  onReopen: (() => void) | null;
  onWithdraw: (() => void) | null;
  isBusy: boolean;
}

const Bar = ({ note, children }: { note?: string; children: ReactNode }) => (
  <div className={cn(DETAIL_FOOTER_CLASS, 'flex flex-col gap-2')}>
    {note && <p className="t-meta text-text-muted">{note}</p>}
    <div className="flex gap-2 *:min-w-0">{children}</div>
  </div>
);

const claimNote = (ticket: Ticket) => {
  if (!isAwaitingAssigneeClaim(ticket)) return 'First to claim gets it. The time starts then.';
  const giver = ticket.headClaimer?.firstName ?? ticket.assignmentApprover?.firstName;
  return `${giver ? `${giver} gave this to you.` : 'Given to you.'} The time starts when you claim it.`;
};

/** At most two buttons, for this person's next step. Every other move is in the status at the top. */
export const PhoneTicketFooter = ({
  ticket, canMove, isVerifier, needsMyDecision, canApprove, finalApproval, isVerifying, onVerify, onMove, onApproveNew, onDecline, onSendAgain, onReopen, onWithdraw, isBusy,
}: PhoneTicketFooterProps) => {
  const { user } = useAuth();
  const claim = useClaimTicketMutation('Claimed, the time has started');

  if (needsMyDecision) {
    return <Bar><DecisionButtons className="flex-1" sendBackLabel="Decline" sendBackIcon={Ban} disabled={isBusy} onApprove={onApproveNew} onSendBack={onDecline} /></Bar>;
  }
  if (canApprove) {
    return (
      <Bar>
        <TicketVerificationActions
          ticketTitle={ticket.title}
          isPending={isVerifying}
          finalApproval={finalApproval}
          onApprove={() => onVerify({ action: 'APPROVE' })}
          onSendBack={(note) => onVerify({ action: 'REJECT', note })}
        />
      </Bar>
    );
  }
  if (isAwaitingClaim(ticket) && canClaim(user, ticket)) {
    return (
      <Bar note={claimNote(ticket)}>
        <Button size="lg" className="flex-1 font-display" isLoading={claim.isPending} onClick={() => { haptic('tap'); claim.mutate({ id: ticket.id }); }}>
          {!claim.isPending && <Hand aria-hidden="true" />}
          Claim it
        </Button>
      </Bar>
    );
  }
  if (onSendAgain || onReopen) {
    return (
      <Bar>
        {onReopen && <Button size="lg" variant={onSendAgain ? 'outline' : 'primary'} className={cn('font-display', !onSendAgain && 'flex-1')} isLoading={isBusy} onClick={onReopen}><RotateCcw aria-hidden="true" />Reopen</Button>}
        {onSendAgain && <Button size="lg" className="flex-1 font-display" disabled={isBusy} onClick={onSendAgain}>{!onReopen && <RotateCcw aria-hidden="true" />}Edit and send again</Button>}
      </Bar>
    );
  }
  if (canMove && isVerifier && ticket.status === 'CLOSED') {
    return <Bar><Button size="lg" variant="outline" className="flex-1 font-display" disabled={isBusy} onClick={() => onMove('IN_PROGRESS')}><RotateCcw aria-hidden="true" />Reopen</Button></Bar>;
  }

  const isWorker = !!user && ticket.assigneeId === user.id;
  if (canMove && isWorker) {
    const finishing = ticket.status === 'IN_PROGRESS';
    if (finishing) {
      return (
        <Bar>
          <Button size="lg" variant="outline" className="shrink-0 font-display" disabled={isBusy} onClick={() => onMove('ON_HOLD')}><PauseCircle aria-hidden="true" />Hold</Button>
          <Button size="lg" className="flex-1 font-display" isLoading={isBusy} onClick={() => onMove('PENDING_APPROVAL')}>{!isBusy && <Check aria-hidden="true" />}{HAND_IN_LABEL}</Button>
        </Bar>
      );
    }
    return (
      <Bar>
        <Button size="lg" className="flex-1 font-display" isLoading={isBusy} onClick={() => onMove('IN_PROGRESS')}>
          {!isBusy && <Play aria-hidden="true" />}
          {ticket.status === 'ON_HOLD' ? 'Resume work' : 'Start work'}
        </Button>
      </Bar>
    );
  }
  if (!onWithdraw) return null;
  return <Bar><Button size="lg" variant="outline" className="flex-1 font-display text-danger" disabled={isBusy} onClick={onWithdraw}><Trash2 aria-hidden="true" />Withdraw</Button></Bar>;
};
