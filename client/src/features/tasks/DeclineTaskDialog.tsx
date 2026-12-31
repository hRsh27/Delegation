import { ReasonSheet } from '../../components/reasonSheet';
import { useIsPhone } from '../../lib/useMediaQuery';
import { DeclineTicketDialog } from '../tickets/detail/DeclineTicketDialog';
import type { Task } from '../../api/task';
import { useDeclineTaskMutation } from './hook';

const REASONS = ['Not our department', 'Already done', 'Not enough detail', 'Duplicate delegation'];
/** The server refuses a shorter reason. */
const MIN_REASON = 5;

interface DeclineTaskDialogProps {
  task: Task;
  open: boolean;
  onClose: () => void;
}

export const DeclineTaskDialog = ({ task, open, onClose }: DeclineTaskDialogProps) => {
  const isPhone = useIsPhone();
  const declineMut = useDeclineTaskMutation();
  const decline = (reason: string) => declineMut.mutate({ id: task.id, reason }, { onSuccess: onClose });

  if (isPhone) {
    return open && (
      <ReasonSheet
        title="Why decline it?"
        description="It goes back to the person who sent it. No score is affected."
        reasons={REASONS}
        placeholder="For example: this is for the IT team, please raise it with them."
        confirmLabel="Decline delegation"
        tone="danger"
        minLength={MIN_REASON}
        isSubmitting={declineMut.isPending}
        onCancel={onClose}
        onConfirm={decline}
      />
    );
  }
  return (
    <DeclineTicketDialog noun="delegation" open={open} ticketTitle={task.title} isPending={declineMut.isPending} onCancel={onClose} onConfirm={decline} />
  );
};
