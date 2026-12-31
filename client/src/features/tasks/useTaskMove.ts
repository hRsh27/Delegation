import { useState } from 'react';
import { toast } from 'sonner';
import { useAddMoveFilesMutation, useUpdateTaskMutation } from './hook';
import { STATUS_LABEL } from './taskDisplay';
import { TASK_FILE_RULE, reportDropped } from '../../lib/attachmentRules';
import type { Task } from '../../api/task';

export interface TaskMove { task: Task; toStatus: Task['status'] }

const movedText = ({ task, toStatus }: TaskMove) => {
  if (task.status === 'done') return 'Delegation reopened';
  return toStatus === 'pending_approval' ? 'Marked completed, waiting for approval' : `Moved to ${STATUS_LABEL[toStatus]}`;
};

/** Changes a status with its remark. Files go up first, so whoever is told about the change finds them there, and a failed upload leaves the status as it was. */
export const useTaskMove = (onMoved: () => void) => {
  const [progress, setProgress] = useState<number | null>(null);
  const update = useUpdateTaskMutation({ silent: true });
  const addFiles = useAddMoveFilesMutation(setProgress);

  const commit = async (move: TaskMove, statusRemark: string, files: File[]) => {
    try {
      if (files.length) {
        const { data } = await addFiles.mutateAsync({ id: move.task.id, files });
        reportDropped(files.length, data.length, TASK_FILE_RULE);
      }
      await update.mutateAsync({ id: move.task.id, payload: { status: move.toStatus, statusRemark: statusRemark || undefined } });
      onMoved();
      toast.success(movedText(move));
    } catch {
      // Both mutations show their own message, and the popup stays open with the remark and the files.
    } finally {
      setProgress(null);
    }
  };

  return { commit, isMoving: addFiles.isPending || update.isPending, isUploading: addFiles.isPending, progress };
};
