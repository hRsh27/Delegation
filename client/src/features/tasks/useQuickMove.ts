import { useCallback } from 'react';
import { toast } from 'sonner';
import { haptic } from '../../lib/haptics';
import type { Task } from '../../api/task';
import { HOLD_MS, holdMove, undoMove } from './heldMoves';
import { useUpdateTaskMutation } from './hook';
import { quickMoveRemark } from './taskStatusModel';

/** Starts or resumes work with one tap and an Undo, no popup. Returns false for any move that needs a note. */
export const useQuickMove = () => {
  const { mutateAsync } = useUpdateTaskMutation({ silent: true });
  return useCallback((task: Task, status: Task['status']): boolean => {
    const statusRemark = quickMoveRemark(task.status, status);
    if (!statusRemark) return false;
    const toastId = `held-move-${task.id}`;
    haptic('tap');
    holdMove(task.id, status, () => {
      toast.dismiss(toastId);
      return mutateAsync({ id: task.id, payload: { status, statusRemark } });
    });
    toast.success(task.status === 'on_hold' ? 'Work resumed' : 'Work started', {
      id: toastId,
      duration: HOLD_MS,
      action: { label: 'Undo', onClick: () => undoMove(task.id) },
    });
    return true;
  }, [mutateAsync]);
};
