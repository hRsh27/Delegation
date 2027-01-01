import { DeclineTicketDialog } from '../tickets/detail/DeclineTicketDialog';
import type { Task } from '../../api/task';
import { useDeclineTaskMutation } from './hook';

interface DeclineTaskDialogProps {
  task: Task;
  open: boolean;
  onClose: () => void;
}

export const DeclineTaskDialog = ({ task, open, onClose }: DeclineTaskDialogProps) => {
  const declineMut = useDeclineTaskMutation();
  return (
    <DeclineTicketDialog
      noun="delegation"
      open={open}
      ticketTitle={task.title}
      isPending={declineMut.isPending}
      onCancel={onClose}
      onConfirm={(reason) => declineMut.mutate({ id: task.id, reason }, { onSuccess: onClose })}
    />
  );
};
