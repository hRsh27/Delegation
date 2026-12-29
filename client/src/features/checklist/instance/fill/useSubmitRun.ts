import { useCallback } from 'react';
import { useConfirm } from '@/components/confirmDialog';
import { errorMessage } from '../../../../lib/queryHelpers';
import { useSubmitChecklistInstanceMutation } from '../../hook';
import type { SubmitSummary } from './submitSummary';
import type { ChecklistInstance } from '../../../../api/checklistInstances';

/** onSubmitted moves on from the run's own page. A page that lists the run stays where it is. */
export const useSubmitRun = (instanceId: string, summary?: () => SubmitSummary, onSubmitted?: (run: ChecklistInstance) => void, finishes = false) => {
  const submit = useSubmitChecklistInstanceMutation();
  const confirm = useConfirm();
  const { mutate } = submit;
  const send = useCallback(async () => {
    if (summary) {
      const { title, description } = summary();
      const ok = await confirm({ title, description, confirmLabel: 'Submit', cancelLabel: 'Check again' });
      if (!ok) return;
    }
    mutate(instanceId, { onSuccess: onSubmitted });
  }, [mutate, instanceId, confirm, summary, onSubmitted]);
  return {
    send,
    /** An audit with nothing missing finishes when it is sent in; everything else goes for approval. */
    label: finishes ? 'Submit audit' : 'Submit for approval',
    pending: submit.isPending,
    failed: submit.isError && !submit.isPending,
    errorText: errorMessage(submit.error, "Couldn't reach the server."),
  };
};

export type SubmitRun = ReturnType<typeof useSubmitRun>;
