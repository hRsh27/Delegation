import { useCallback } from 'react';
import { useSetChecklistInstanceItemDoneMutation } from '../hook';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';
import { useReviewEdits } from './reviewEdits';

/** N/A is one tap when the run's departments and stores don't ask for a reason; otherwise it opens the reason dialog. */
export const useMarkNotApplicable = (item: ChecklistInstanceItem, instanceId: string) => {
  const mutation = useSetChecklistInstanceItemDoneMutation(instanceId);
  const { record } = useReviewEdits();
  const markNow = useCallback(() => {
    record(item);
    mutation.mutate({ itemId: item.id, isDone: true, notApplicable: true });
  }, [item, mutation, record]);
  return { needsReason: item.naCommentRequired !== false, markNow, pending: mutation.isPending };
};
