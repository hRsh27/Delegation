import { DecisionButtons } from './DecisionButtons';

interface ApprovalButtonsProps {
  finalApproval?: boolean;
  isApproving: boolean;
  disabled: boolean;
  onApprove: () => void;
  onSendBack: () => void;
}

/** The decision at the foot of a ticket or delegation. A press here does not reach the card behind it. */
export const ApprovalButtons = ({ finalApproval = true, isApproving, disabled, onApprove, onSendBack }: ApprovalButtonsProps) => (
  <div className="flex max-sm:flex-1 sm:w-80" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    <DecisionButtons
      className="flex-1"
      approveHint={finalApproval ? undefined : 'Approve for my department'}
      approving={isApproving}
      disabled={disabled}
      onApprove={onApprove}
      onSendBack={onSendBack}
    />
  </div>
);
