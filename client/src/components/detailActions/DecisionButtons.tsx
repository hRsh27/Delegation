import { Check, CornerUpLeft, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';
import { Button } from '../button';
import { SEND_BACK_CLASS } from './decisionLook';

interface DecisionButtonsProps {
  onApprove: () => void;
  onSendBack: () => void;
  approveLabel?: string;
  /** The whole story, such as who approves next: read out, and shown on hover. */
  approveHint?: string;
  sendBackLabel?: string;
  sendBackIcon?: LucideIcon;
  approving?: boolean;
  disabled?: boolean;
  className?: string;
}

/** Send back and Approve side by side, the same on every card and page. Only Approve is solid, so it is clear which one moves the work on. */
export const DecisionButtons = ({
  onApprove, onSendBack, approveLabel = 'Approve', approveHint, sendBackLabel = 'Send back', sendBackIcon: SendBackIcon = CornerUpLeft, approving = false, disabled = false, className,
}: DecisionButtonsProps) => (
  <div className={cn('flex min-w-0 items-center gap-2', className)}>
    <Button size="sm" variant="outline" className={cn(SEND_BACK_CLASS, 'flex-1 font-display')} disabled={disabled} onClick={() => { haptic('tap'); onSendBack(); }}>
      <SendBackIcon aria-hidden="true" />
      {sendBackLabel}
    </Button>
    <Button
      size="sm"
      variant="success"
      className="min-w-0 flex-1 font-display [&>span]:min-w-0"
      title={approveHint}
      aria-label={approveHint}
      isLoading={approving}
      disabled={disabled}
      onClick={() => { haptic('tap'); onApprove(); }}
    >
      {!approving && <Check aria-hidden="true" />}
      <span className="truncate">{approveLabel}</span>
    </Button>
  </div>
);
