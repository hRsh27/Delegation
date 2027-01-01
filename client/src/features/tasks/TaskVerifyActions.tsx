import { useState } from 'react';
import { Check, CornerUpLeft, Loader2 } from 'lucide-react';
import { ApprovalButtons } from '../../components/detailActions';
import { ReasonSheet } from '../../components/reasonSheet';
import { useIsPhone } from '../../lib/useMediaQuery';
import { StatusRemarkDialog } from '../../components/statusRemarkDialog';
import { useVerifyTaskMutation } from './hook';
import { TaskStatusChip } from './TaskStatusChip';
import type { Task } from '../../api/task';

interface TaskVerifyActionsProps {
  task: Task;
  compact?: boolean;
  onDecided?: () => void;
  nested?: boolean;
  finalApproval?: boolean;
}

const SEND_BACK_SUGGESTIONS = ['Photos are missing', 'Not finished yet', 'Please redo this part'];

const iconButtonClass = (tone: 'success' | 'danger') =>
  `flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:opacity-50 pointer-coarse:size-11 ${
    tone === 'success' ? 'bg-success-strong text-white hover:opacity-95' : 'border border-border text-text-secondary hover:border-border-hover hover:text-text'
  }`;

export const TaskVerifyActions = ({ task, compact = false, onDecided, nested = false, finalApproval = true }: TaskVerifyActionsProps) => {
  const verifyMut = useVerifyTaskMutation();
  const isPhone = useIsPhone();
  const [sendingBack, setSendingBack] = useState(false);

  const approve = () => verifyMut.mutate({ id: task.id, payload: { action: 'APPROVE' } }, { onSuccess: onDecided });

  const sendBack = (note: string) => verifyMut.mutate(
    { id: task.id, payload: { action: 'REJECT', note } },
    { onSuccess: () => { setSendingBack(false); onDecided?.(); } },
  );
  const sendBackPlaceholder = "e.g. The second counter's photos are missing. Please add them and mark it completed again.";

  const sendBackDialog = sendingBack && (isPhone ? (
    <ReasonSheet
      title="What needs fixing?"
      description="Everyone on this delegation sees this."
      reasons={SEND_BACK_SUGGESTIONS}
      placeholder={sendBackPlaceholder}
      confirmLabel="Send back"
      isSubmitting={verifyMut.isPending}
      onCancel={() => setSendingBack(false)}
      onConfirm={sendBack}
    />
  ) : (
    <StatusRemarkDialog
      nested={nested}
      title="Send back for changes"
      itemTitle={task.title}
      from={<TaskStatusChip status={task.status} />}
      to={<TaskStatusChip status="in_progress" />}
      confirmLabel="Send back"
      description="Everyone on this delegation sees this."
      placeholder={sendBackPlaceholder}
      suggestions={SEND_BACK_SUGGESTIONS}
      isSubmitting={verifyMut.isPending}
      onCancel={() => setSendingBack(false)}
      onConfirm={sendBack}
    />
  ));

  if (compact) {
    return (
      <div className="flex items-center gap-2" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
        <button
          type="button"
          aria-label={finalApproval ? 'Approve' : 'Approve for my department'}
          title={finalApproval ? 'Approve' : 'Approve for my department'}
          disabled={verifyMut.isPending}
          onClick={approve}
          className={iconButtonClass('success')}
        >
          {verifyMut.isPending && !sendingBack ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
        </button>
        <button
          type="button"
          aria-label="Send back"
          title="Send back"
          disabled={verifyMut.isPending}
          onClick={() => setSendingBack(true)}
          className={iconButtonClass('danger')}
        >
          <CornerUpLeft size={16} />
        </button>
        {sendBackDialog}
      </div>
    );
  }

  return (
    <>
      <ApprovalButtons
        finalApproval={finalApproval}
        isApproving={verifyMut.isPending && !sendingBack}
        disabled={verifyMut.isPending}
        onApprove={approve}
        onSendBack={() => setSendingBack(true)}
      />
      {sendBackDialog}
    </>
  );
};
