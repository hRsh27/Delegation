import type { ReactNode } from 'react';
import { Ban, Check, CircleCheck, Hand, Hourglass, ShieldQuestion } from 'lucide-react';
import { Button } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { CARD_INSET_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface Person {
  firstName: string;
  lastName?: string | null;
}

export interface HeadClaimControl {
  claimedBy: string | null;
  canClaim: boolean;
  isClaiming: boolean;
  onClaim: () => void;
}

export interface DepartmentDecision {
  name: string;
  approved: boolean;
  approverName?: string;
  mine?: boolean;
}

interface HeadDecisionPanelProps {
  itemTitle: string;
  noun?: 'ticket' | 'delegation';
  raiser: Person | null;
  departmentName?: string;
  departments?: DepartmentDecision[];
  canDecide: boolean;
  isApproving: boolean;
  isDeclining: boolean;
  onApprove: () => void;
  onDecline: () => void;
  children?: ReactNode;
  approveLabel?: string;
  approveDisabled?: boolean;
  decideText?: string;
  claim?: HeadClaimControl;
  /** Keeps the words and leaves the buttons to the caller. */
  buttonsElsewhere?: boolean;
}

export const HeadDecisionPanel = ({
  itemTitle,
  noun = 'ticket',
  raiser,
  departmentName,
  departments,
  canDecide,
  isApproving,
  isDeclining,
  onApprove,
  onDecline,
  children,
  approveLabel = 'Approve',
  approveDisabled = false,
  decideText,
  claim,
  buttonsElsewhere = false,
}: HeadDecisionPanelProps) => {
  const busy = isApproving || isDeclining || !!claim?.isClaiming;
  const mustClaim = !!claim && !claim.claimedBy;
  const showClaim = mustClaim && !!claim?.canClaim;
  const showDecide = canDecide && !mustClaim;
  const acting = showClaim || showDecide;
  const heading = showClaim
    ? `Claim this ${noun} to take charge`
    : acting
      ? claim ? 'Set the time and assign it' : `This ${noun} needs your decision`
      : claim?.claimedBy
        ? `${claim.claimedBy} claimed it and is assigning it`
        : (departments?.length ?? 0) > 1 ? 'Waiting for the department heads' : `Waiting for the ${departmentName ?? 'department'} head`;
  const raiserName = raiser ? raiser.firstName : 'Someone';
  const several = (departments?.length ?? 0) > 1;
  const where = several ? 'departments below' : departmentName ? `${departmentName} department` : 'your department';
  const waitingFor = departments?.filter((d) => !d.approved).map((d) => d.name) ?? [];

  return (
    <section
      aria-label="Department head decision"
      className="flex flex-col gap-3 rounded-xl border border-primary-500/30 bg-primary-500/5 p-3.5 sm:p-4"
    >
      <div className="flex items-start gap-3">
        <span
          className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-600 text-white"
          aria-hidden="true"
        >
          {showClaim ? <Hand size={16} /> : acting ? <ShieldQuestion size={16} /> : <Hourglass size={16} />}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="t-card font-display font-bold leading-snug text-text">{heading}</h2>
          <p className="t-meta leading-relaxed text-text-secondary">
            {acting
              ? decideText ?? `${raiserName} sent "${itemTitle}" to the ${where}. Nobody can start until ${several ? 'every head has approved it' : 'you approve it'}.`
              : several
                ? `Work starts once every head approves it${waitingFor.length ? `. Still waiting for ${waitingFor.join(', ')}` : ''}. If one declines, you will see the reason here.`
                : 'Work starts as soon as they approve it. If they decline, you will see their reason here.'}
          </p>
        </div>
      </div>

      {several && (
        <ul className="flex flex-col gap-1.5" aria-label="Department approvals">
          {departments!.map((d) => (
            <li key={d.name} className={cn(CARD_INSET_CLASS, 'flex items-center gap-2 px-2.5 py-1.5')}>
              <span className={`flex size-5 shrink-0 items-center justify-center rounded-full text-white ${d.approved ? 'bg-success' : 'bg-primary-600'}`} aria-hidden="true">
                {d.approved ? <Check size={12} strokeWidth={3} /> : <Hourglass size={12} strokeWidth={2.6} />}
              </span>
              <span className="min-w-0 flex-1 truncate t-card font-display font-semibold text-text">{d.name}{d.mine && !d.approved ? ' (you)' : ''}</span>
              <span className="shrink-0 t-meta font-medium text-text-muted">{d.approved ? `Approved${d.approverName ? ` by ${d.approverName}` : ''}` : 'Waiting'}</span>
            </li>
          ))}
        </ul>
      )}

      {showDecide && children}

      {acting && !buttonsElsewhere && (
        <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end sm:gap-3">
          <Button
            variant="outline"
            onClick={() => { haptic('tap'); onDecline(); }}
            disabled={busy}
            isLoading={isDeclining}
            className="h-11 gap-1.5 border-danger/40 font-display font-semibold text-danger hover:border-danger hover:bg-danger/10 hover:text-danger sm:h-10"
          >
            <Ban size={16} aria-hidden="true" />
            Decline
          </Button>
          {showClaim ? (
            <Button
              variant="primary"
              onClick={() => { haptic('tap'); claim?.onClaim(); }}
              disabled={busy}
              isLoading={claim?.isClaiming}
              className="h-11 gap-1.5 font-display font-semibold sm:h-10"
            >
              <Hand size={16} aria-hidden="true" />
              Claim it
            </Button>
          ) : (
            <Button
              variant="primary"
              onClick={() => { haptic('tap'); onApprove(); }}
              disabled={busy || approveDisabled}
              isLoading={isApproving}
              className="h-11 gap-1.5 bg-success font-display font-semibold text-white hover:bg-success/90 hover:text-white sm:h-10"
            >
              <CircleCheck size={16} aria-hidden="true" />
              {approveLabel}
            </Button>
          )}
        </div>
      )}
    </section>
  );
};
