import { ReasonSheet } from '../../components/reasonSheet';
import { StatusRemarkDialog } from '../../components/statusRemarkDialog';
import { useIsPhone } from '../../lib/useMediaQuery';
import type { Task } from '../../api/task';
import { useReopenTaskMutation } from './hook';
import { TaskStatusChip } from './TaskStatusChip';

const TITLE = 'What is not as you asked?';
const DESCRIPTION = 'It goes back to be done again. Everyone on it sees this.';
const PLACEHOLDER = 'e.g. The banner is the wrong size. Please print it again.';
const REASONS = ['Not done as I asked', 'Some work is missing', 'Please do it again'];

export const ReopenTaskDialog = ({ task, onClose }: { task: Task; onClose: () => void }) => {
  const isPhone = useIsPhone();
  const reopenMut = useReopenTaskMutation();
  const reopen = (complaint: string) => reopenMut.mutate({ id: task.id, complaint }, { onSuccess: onClose });

  if (isPhone) {
    return (
      <ReasonSheet
        title={TITLE}
        description={DESCRIPTION}
        reasons={REASONS}
        placeholder={PLACEHOLDER}
        confirmLabel="Reopen"
        isSubmitting={reopenMut.isPending}
        onCancel={onClose}
        onConfirm={reopen}
      />
    );
  }
  return (
    <StatusRemarkDialog
      nested
      title={TITLE}
      itemTitle={task.title}
      from={<TaskStatusChip status={task.status} />}
      to={<TaskStatusChip status="in_progress" />}
      confirmLabel="Reopen"
      description={DESCRIPTION}
      placeholder={PLACEHOLDER}
      suggestions={REASONS}
      isSubmitting={reopenMut.isPending}
      onCancel={onClose}
      onConfirm={reopen}
    />
  );
};
