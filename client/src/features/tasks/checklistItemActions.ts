import type { UseMutationResult } from '@tanstack/react-query';
import type { CaptureMethod, TaskChecklistItem, TaskImage } from '../../api/taskChecklist';

type Send<V> = Pick<UseMutationResult<unknown, unknown, V>, 'isPending' | 'isError' | 'error'> & {
  mutate: (vars: V) => void;
  mutateAsync: (vars: V) => Promise<unknown>;
};

/** What a checklist row can do. Delegations and tickets save to different places, so each brings its own. */
export interface ChecklistItemActions {
  updateItem: Send<{ id: string; payload: { isDone: false } }>;
  updateRemarks: Send<{ id: string; remarks: string }>;
  completeItem: Send<string>;
  deleteItem: Send<string>;
  uploadImages: Send<{ itemId: string; files: File[]; captureMethod: CaptureMethod }>;
  deleteImage: Send<string>;
}

/** The same item on a delegation and on a ticket, without the id of the list it belongs to. */
export type WorkChecklistItem = Omit<TaskChecklistItem, 'taskChecklistId' | 'images'> & {
  images: Omit<TaskImage, 'taskChecklistItemId'>[];
};
