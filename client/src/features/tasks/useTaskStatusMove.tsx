import { useCallback, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { TaskStatusRemarkDialog } from './TaskStatusRemarkDialog';
import { ReopenTaskDialog } from './ReopenTaskDialog';
import { canReopenAsRaiser, runsDelegations } from './taskPermissions';
import { flushMove } from './heldMoves';
import { useTaskMove, type TaskMove } from './useTaskMove';
import { STATUS_LABEL } from './taskDisplay';
import { useAuth } from '../../context/AuthContext';
import { OWN_SCOPE_ROLES } from '../../api/auth';
import { FRONT_LINE_BACK_MESSAGE, handInStatus, isBackwardMove } from './taskStatusModel';
import type { Task } from '../../api/task';

export const useTaskStatusMove = () => {
  const { user } = useAuth();
  const frontLine = !!user && OWN_SCOPE_ROLES.includes(user.role);
  const [pendingMove, setPendingMove] = useState<TaskMove | null>(null);
  const [reopening, setReopening] = useState<Task | null>(null);
  const { commit, isMoving, isUploading, progress } = useTaskMove(() => setPendingMove(null));

  const requestMove = useCallback((task: Task, toStatus: Task['status']) => {
    if (task.status === toStatus) return;

    if (canReopenAsRaiser(task, user) && isBackwardMove(task.status, toStatus)) {
      setReopening(task);
      return;
    }

    if (frontLine && isBackwardMove(task.status, toStatus)) {
      toast.error(FRONT_LINE_BACK_MESSAGE);
      return;
    }

    if (task.status === 'done' && !runsDelegations(user)) {
      toast.error('This delegation is closed. Only an admin or PC can reopen it.');
      return;
    }

    if (toStatus === 'done' && !task.withinTeam) {
      toast.error('A delegation is marked done when a reviewer approves it.');
      return;
    }

    if (toStatus === handInStatus(task) && task.status !== 'in_progress') {
      toast.error(`Move this delegation to ${STATUS_LABEL.in_progress} before marking it completed.`);
      return;
    }

    if (toStatus === 'on_hold' && task.status !== 'todo' && task.status !== 'in_progress') {
      toast.error(`Only a delegation that is ${STATUS_LABEL.todo} or ${STATUS_LABEL.in_progress} can be put on hold.`);
      return;
    }
    if (task.status === 'on_hold' && toStatus !== 'in_progress') {
      toast.error(`Resume this delegation to ${STATUS_LABEL.in_progress} first.`);
      return;
    }

    // The next step settles the last one, so its Undo does not stay over the popup.
    void flushMove(task.id);
    setPendingMove({ task, toStatus });
  }, [frontLine, user]);

  const statusRemarkDialog: ReactNode = reopening ? <ReopenTaskDialog task={reopening} onClose={() => setReopening(null)} /> : pendingMove && (
    <TaskStatusRemarkDialog
      task={pendingMove.task}
      toStatus={pendingMove.toStatus}
      isSubmitting={isMoving}
      isUploading={isUploading}
      progress={progress}
      onCancel={() => { if (!isMoving) setPendingMove(null); }}
      onConfirm={(statusRemark, files) => void commit(pendingMove, statusRemark, files)}
    />
  );

  return { requestMove, statusRemarkDialog };
};
