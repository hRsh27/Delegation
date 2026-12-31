import { ReasonSheet } from '../../components/reasonSheet';
import { useIsPhone } from '../../lib/useMediaQuery';
import { StatusRemarkDialog } from '../../components/statusRemarkDialog';
import { StatusChip, type StatusChipStatus } from '../../components';
import { STATUS_LABEL } from './taskDisplay';
import { confirmLabelFor, moveKindOf, quickMoveRemark, type MoveKind } from './taskStatusModel';
import type { Task } from '../../api/task';

interface TaskStatusRemarkDialogProps {
  task: Task;
  toStatus: Task['status'];
  onCancel: () => void;
  onConfirm: (remark: string) => void;
  isSubmitting?: boolean;
  nested?: boolean;
}

const STATUS_CHIP_KEY: Record<Task['status'], StatusChipStatus> = {
  draft: 'open',
  todo: 'open',
  in_progress: 'in_progress',
  pending_approval: 'pending_approval',
  done: 'completed',
  on_hold: 'on_hold',
};

const StatusPill = ({ status }: { status: Task['status'] }) => (
  <StatusChip status={STATUS_CHIP_KEY[status]} label={STATUS_LABEL[status]} />
);

const MOVE_COPY: Record<MoveKind, { title?: string; line: string }> = {
  review: { title: 'What was done?', line: 'Your head checks it next, then PC.' },
  hold: { title: 'Why is it on hold?', line: 'The due date keeps running.' },
  reopen: { title: 'Why reopen it?', line: 'It needs approval again.' },
  back: { title: 'Why move it back?', line: 'Everyone on it sees the note.' },
  quick: { line: 'A remark helps the team, but you can skip it.' },
};

const REMARK_SUGGESTIONS: Record<Task['status'], string[]> = {
  draft: ['Saving as a draft for now'],
  todo: ['Moving back, needs more detail', 'Not started yet'],
  in_progress: ['Started working on it', 'Picked this up today', 'Back on it'],
  pending_approval: ['Finished, ready for review', 'Completed as requested'],
  done: ['Reviewed and approved', 'All good, closing this'],
  on_hold: ['Waiting for parts', 'Waiting for someone else', 'Need manager approval'],
};

const REOPEN_SUGGESTIONS = ['Found a problem after approval', 'More work needed'];

export const TaskStatusRemarkDialog = ({
  task, toStatus, onCancel, onConfirm, isSubmitting, nested,
}: TaskStatusRemarkDialogProps) => {
  const kind = moveKindOf(task.status, toStatus);
  const copy = MOVE_COPY[kind];
  const quickRemark = quickMoveRemark(task.status, toStatus);
  const isPhone = useIsPhone();
  const confirmLabel = confirmLabelFor(task.status, toStatus, STATUS_LABEL[toStatus]);
  const suggestions = kind === 'reopen' ? REOPEN_SUGGESTIONS : REMARK_SUGGESTIONS[toStatus];
  const confirm = (remark: string) => onConfirm(remark || quickRemark || '');

  if (isPhone) {
    return (
      <ReasonSheet
        title={task.status === 'pending_approval' ? 'Why take it back?' : copy.title ?? confirmLabel}
        description={copy.line}
        reasons={suggestions}
        ownLabel={kind === 'review' ? 'Write your own' : undefined}
        confirmLabel={confirmLabel}
        optional={!!quickRemark}
        isSubmitting={isSubmitting}
        onCancel={onCancel}
        onConfirm={confirm}
      />
    );
  }

  return (
    <StatusRemarkDialog
      itemTitle={task.title}
      from={<StatusPill status={task.status} />}
      to={<StatusPill status={toStatus} />}
      confirmLabel={confirmLabel}
      title={copy.title ?? confirmLabel}
      description={copy.line}
      suggestions={suggestions}
      onCancel={onCancel}
      optional={!!quickRemark}
      onConfirm={confirm}
      isSubmitting={isSubmitting}
      nested={nested}
    />
  );
};
