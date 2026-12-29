import { ChevronDown, ChevronRight, MoreHorizontal, PauseCircle, RotateCcw, Undo2, type LucideIcon } from 'lucide-react';
import { Button } from '../../components';
import { DETAIL_FOOTER_CLASS } from '../../components/detailLayout';
import { Dropdown } from '@/components/dropdown';
import { cn } from '@/lib/utils';
import { STATUS_LABEL } from './taskDisplay';
import { BACK_LABEL, FORWARD_LABEL } from './taskStatusModel';
import { TaskVerifyActions } from './TaskVerifyActions';
import type { Task } from '../../api/task';

interface TaskFooterProps {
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

interface Move {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

const WIDE_ON_PHONE = 'max-sm:min-w-0 max-sm:flex-1 font-display';

/** The bar at the bottom. It holds what this person can do next, and is not there when they can do nothing. */
export const TaskFooter = ({ task, canMove, isWorker, canApprove, finalApproval, nextStatus, onAdvance, onBack, onHold, onReopen, onSendAgain, isAdvancing, onClose }: TaskFooterProps) => {
  if (canApprove && task.status === 'pending_approval') {
    return (
      <div className={cn(DETAIL_FOOTER_CLASS, 'flex items-center justify-between gap-4')}>
        <p className="t-meta text-text-muted max-sm:hidden">{finalApproval ? 'This is the final approval.' : 'After you approve, the PC does the final check.'}</p>
        <TaskVerifyActions task={task} onDecided={onClose} nested finalApproval={finalApproval} />
      </div>
    );
  }

  const advance: Move | null = canMove && nextStatus
    ? { label: FORWARD_LABEL[task.status] ?? `Move to ${STATUS_LABEL[nextStatus]}`, icon: ChevronRight, onClick: onAdvance }
    : null;
  const others: Move[] = canMove
    ? [
        ...(onHold ? [{ label: 'Put on hold', icon: PauseCircle, onClick: onHold }] : []),
        ...(onBack ? [{ label: BACK_LABEL[task.status] ?? 'Move back', icon: Undo2, onClick: onBack }] : []),
        ...(onReopen ? [{ label: BACK_LABEL.done ?? 'Reopen', icon: RotateCcw, onClick: onReopen }] : []),
      ]
    : [];
  const primary = onSendAgain
    ? { label: 'Edit and send again', icon: RotateCcw, onClick: onSendAgain }
    : advance && (isWorker || task.status === 'draft') ? advance : null;
  const rest = advance && !primary ? [advance, ...others] : others;
  if (!primary && !rest.length) return null;

  const [only] = rest;
  const secondary = !only ? null : rest.length === 1 ? (
    <Button variant="outline" size="sm" onClick={only.onClick} disabled={isAdvancing} className={WIDE_ON_PHONE}>
      <only.icon aria-hidden="true" />
      {only.label}
    </Button>
  ) : (
    <Dropdown
      title="Change status"
      items={rest}
      trigger={primary ? (
        <Button variant="outline" size="sm" className="px-2.5 pointer-coarse:min-w-11" aria-label="More status actions"><MoreHorizontal /></Button>
      ) : (
        <Button variant="outline" size="sm" className={WIDE_ON_PHONE} isLoading={isAdvancing}>
          Change status
          <ChevronDown aria-hidden="true" />
        </Button>
      )}
    />
  );

  return (
    <div className={cn(DETAIL_FOOTER_CLASS, 'flex items-center justify-end gap-2')}>
      {primary && (
        <Button size="sm" className={WIDE_ON_PHONE} isLoading={isAdvancing} onClick={primary.onClick}>
          {!isAdvancing && <primary.icon aria-hidden="true" />}
          {primary.label}
        </Button>
      )}
      {secondary}
    </div>
  );
};
