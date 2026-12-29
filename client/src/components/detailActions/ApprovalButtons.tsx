import { CheckCircle2, Undo2 } from 'lucide-react';
import { Button } from '../button';

interface ApprovalButtonsProps {
  finalApproval: boolean;
  isApproving: boolean;
  disabled: boolean;
  onApprove: () => void;
  onSendBack: () => void;
}

/** Approve and Send back side by side at the same width, so neither is cut on a small phone. */
export const ApprovalButtons = ({ finalApproval, isApproving, disabled, onApprove, onSendBack }: ApprovalButtonsProps) => (
  <div className="grid grid-cols-2 gap-2 max-sm:flex-1 sm:w-80" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    <Button
      className="h-11 bg-success-strong px-2 font-display text-white hover:opacity-95 focus-visible:ring-success"
      aria-label={finalApproval ? 'Approve' : 'Approve, send to PC'}
      disabled={disabled}
      isLoading={isApproving}
      onClick={onApprove}
    >
      {!isApproving && <CheckCircle2 aria-hidden="true" />}
      Approve
    </Button>
    <Button variant="outline" className="h-11 px-2 font-display text-text" disabled={disabled} onClick={onSendBack}>
      <Undo2 aria-hidden="true" />
      Send back
    </Button>
  </div>
);
