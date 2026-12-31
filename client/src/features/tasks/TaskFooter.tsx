import { ChevronRight, PauseCircle, RotateCcw, Undo2 } from 'lucide-react';
import { ApprovalBar, DetailActions, type DetailAction } from '../../components/detailActions';
import { STATUS_LABEL } from './taskDisplay';
import { BACK_LABEL, FORWARD_LABEL } from './taskStatusModel';
import { TaskVerifyActions } from './TaskVerifyActions';
import type { Task } from '../../api/task';

export interface TaskFooterProps {
  task: Task;
  canMove: boolean;
  /** The viewer is one of the people doing the work, so moving it on is their main button. */
  isWorker: boolean;
  canApprove: boolean;
  finalApproval: boolean;
  nextStatus: Task['status'] | null;
  onAdvance: () => void;
  onBack: (() => void) | null;
  onHold: (() => void) | null;
  onReopen: (() => void) | null;
  onSendAgain: (() => void) | null;
  isAdvancing: boolean;
  onClose: () => void;
}

export const TaskFooter = ({ task, canMove, isWorker, canApprove, finalApproval, nextStatus, onAdvance, onBack, onHold, onReopen, onSendAgain, isAdvancing, onClose }: TaskFooterProps) => {
  if (canApprove && task.status === 'pending_approval') {
    return (
      <ApprovalBar finalApproval={finalApproval}>
        <TaskVerifyActions task={task} onDecided={onClose} nested finalApproval={finalApproval} />
      </ApprovalBar>
    );
  }

  const advance: DetailAction | null = canMove && nextStatus
    ? { label: FORWARD_LABEL[task.status] ?? `Move to ${STATUS_LABEL[nextStatus]}`, icon: ChevronRight, onClick: onAdvance }
    : null;
  const reopen: DetailAction[] = onReopen ? [{ label: BACK_LABEL.done ?? 'Reopen', icon: RotateCcw, onClick: onReopen }] : [];
  const others: DetailAction[] = canMove
    ? [
        ...(onHold ? [{ label: 'Put on hold', icon: PauseCircle, onClick: onHold }] : []),
        ...(onBack ? [{ label: BACK_LABEL[task.status] ?? 'Move back', icon: Undo2, onClick: onBack }] : []),
        ...reopen,
      ]
    : reopen;
  const primary = onSendAgain
    ? { label: 'Edit and send again', icon: RotateCcw, onClick: onSendAgain }
    : advance && (isWorker || task.status === 'draft') ? advance : null;
  return <DetailActions primary={primary} others={advance && !primary ? [advance, ...others] : others} isBusy={isAdvancing} />;
};
