import type { ComponentProps } from 'react';
import { ChecklistItemRow } from '../tasks/ChecklistItemRow';
import {
  useCompleteChecklistItemMutation,
  useDeleteChecklistImageMutation,
  useDeleteChecklistItemMutation,
  useUpdateChecklistItemMutation,
  useUpdateChecklistItemRemarksMutation,
  useUploadChecklistImagesMutation,
} from './hook';

export const TicketChecklistItemRow = ({ ticketId, ...row }: Omit<ComponentProps<typeof ChecklistItemRow>, 'actions'> & { ticketId: string }) => (
  <ChecklistItemRow
    {...row}
    actions={{
      updateItem: useUpdateChecklistItemMutation(ticketId),
      updateRemarks: useUpdateChecklistItemRemarksMutation(ticketId),
      completeItem: useCompleteChecklistItemMutation(ticketId),
      deleteItem: useDeleteChecklistItemMutation(ticketId),
      uploadImages: useUploadChecklistImagesMutation(ticketId),
      deleteImage: useDeleteChecklistImageMutation(ticketId),
    }}
  />
);
