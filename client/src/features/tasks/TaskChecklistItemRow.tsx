import type { ComponentProps } from 'react';
import { ChecklistItemRow } from './ChecklistItemRow';
import {
  useCompleteTaskChecklistItemMutation,
  useDeleteTaskChecklistItemMutation,
  useDeleteTaskImageMutation,
  useUpdateTaskChecklistItemMutation,
  useUpdateTaskItemRemarksMutation,
  useUploadTaskImagesMutation,
} from './hook';

export const TaskChecklistItemRow = ({ taskId, ...row }: Omit<ComponentProps<typeof ChecklistItemRow>, 'actions'> & { taskId: string }) => (
  <ChecklistItemRow
    {...row}
    actions={{
      updateItem: useUpdateTaskChecklistItemMutation(taskId),
      updateRemarks: useUpdateTaskItemRemarksMutation(taskId),
      completeItem: useCompleteTaskChecklistItemMutation(taskId),
      deleteItem: useDeleteTaskChecklistItemMutation(taskId),
      uploadImages: useUploadTaskImagesMutation(taskId),
      deleteImage: useDeleteTaskImageMutation(taskId),
    }}
  />
);
