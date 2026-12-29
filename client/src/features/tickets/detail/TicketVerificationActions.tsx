import { useState } from 'react';
import { StatusChip } from '../../../components';
import { ApprovalButtons } from '../../../components/detailActions';
import { StatusRemarkDialog } from '../../../components/statusRemarkDialog';
import { TICKET_STATUS_LABEL } from '../../../lib/ticketStatusLabel';

interface TicketVerificationActionsProps {
  ticketTitle: string;
  isPending: boolean;
  finalApproval: boolean;
  onApprove: () => void;
  onSendBack: (note: string) => void;
}

const SEND_BACK_SUGGESTIONS = ['Photo missing', 'Not fixed yet', 'Wrong item'];

export const TicketVerificationActions = ({ ticketTitle, isPending, finalApproval, onApprove, onSendBack }: TicketVerificationActionsProps) => {
  const [sendingBack, setSendingBack] = useState(false);

  return (
    <>
      <ApprovalButtons
        finalApproval={finalApproval}
        isApproving={isPending && !sendingBack}
        disabled={isPending}
        onApprove={onApprove}
        onSendBack={() => setSendingBack(true)}
      />

      {sendingBack && (
        <StatusRemarkDialog
          title="Send back for changes"
          itemTitle={ticketTitle}
          from={<StatusChip status="pending_approval" label={TICKET_STATUS_LABEL.PENDING_APPROVAL} />}
          to={<StatusChip status="in_progress" label={TICKET_STATUS_LABEL.IN_PROGRESS} />}
          confirmLabel="Send back"
          description="The person working on it sees this."
          placeholder="e.g. The photo of the fixed counter is missing."
          suggestions={SEND_BACK_SUGGESTIONS}
          isSubmitting={isPending}
          onCancel={() => setSendingBack(false)}
          onConfirm={(note) => onSendBack(note.trim())}
        />
      )}
    </>
  );
};
