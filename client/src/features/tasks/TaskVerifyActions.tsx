import { useState } from 'react';
import { Check, CheckCircle2, Undo2, Loader2 } from 'lucide-react';
import { Button } from '../../components';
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
  const [sendingBack, setSendingBack] = useState(false);

  const approve = () => verifyMut.mutate({ id: task.id, payload: { action: 'APPROVE' } }, { onSuccess: onDecided });

  const sendBackDialog = sendingBack && (
    <StatusRemarkDialog
      nested={nested}
      title="Send back for changes"
      itemTitle={task.title}
      from={<TaskStatusChip status={task.status} />}
      to={<TaskStatusChip status="in_progress" />}
      confirmLabel="Send back"
      description="Everyone on this delegation sees this."
      placeholder="e.g. The second counter's photos are missing. Please add them and mark it completed again."
      suggestions={SEND_BACK_SUGGESTIONS}
      isSubmitting={verifyMut.isPending}
      onCancel={() => setSendingBack(false)}
      onConfirm={(note) => verifyMut.mutate(
        { id: task.id, payload: { action: 'REJECT', note } },
        { onSuccess: () => { setSendingBack(false); onDecided?.(); } },
      )}
    />
  );

  if (compact) {
    return (
      <div className="flex items-center gap-2" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
        <button
          type="button"
          aria-label={finalApproval ? 'Approve' : 'Approve, send to PC'}
          title={finalApproval ? 'Approve' : 'Approve, send to PC'}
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
          <Undo2 size={16} />
        </button>
        {sendBackDialog}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-2 max-sm:flex-1 sm:w-80" onClick={e => e.stopPropagation()} onKeyDown={e => e.stopPropagation()}>
      <Button
        className="h-11 bg-success-strong px-2 font-display text-white hover:opacity-95 focus-visible:ring-success"
        aria-label={finalApproval ? 'Approve' : 'Approve, send to PC'}
        disabled={verifyMut.isPending}
        isLoading={verifyMut.isPending && !sendingBack}
        onClick={approve}
      >
        {!(verifyMut.isPending && !sendingBack) && <CheckCircle2 aria-hidden="true" />}
        Approve
      </Button>
      <Button
        variant="outline"
        className="h-11 px-2 font-display text-text"
        disabled={verifyMut.isPending}
        onClick={() => setSendingBack(true)}
      >
        <Undo2 aria-hidden="true" />
        Send back
      </Button>
      {sendBackDialog}
    </div>
  );
};
