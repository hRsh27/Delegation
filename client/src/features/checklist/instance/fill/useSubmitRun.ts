import { useCallback, useEffect, useRef, useState } from 'react';
import { useConfirm } from '@/components/confirmDialog';
import { errorMessage } from '../../../../lib/queryHelpers';
import { useSubmitChecklistInstanceMutation } from '../../hook';
import type { SubmitSummary } from './submitSummary';
import type { ChecklistInstance } from '../../../../api/checklistInstances';

/** How long the button says "Sent" before the page moves on. */
const SENT_MS = 700;

/** onSubmitted moves on from the run's own page. A page that lists the run stays where it is. */
export const useSubmitRun = (instanceId: string, summary?: () => SubmitSummary, onSubmitted?: (run: ChecklistInstance) => void, finishes = false) => {
  const submit = useSubmitChecklistInstanceMutation();
  const confirm = useConfirm();
  const { mutate } = submit;
  const [seen, setSeen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const send = useCallback(async () => {
    if (summary) {
      const { title, description } = summary();
      const ok = await confirm({ title, description, confirmLabel: 'Submit', cancelLabel: 'Check again' });
      if (!ok) return;
    }
    setSeen(false);
    mutate(instanceId, {
      onSuccess: (run) => {
        timer.current = window.setTimeout(() => {
          setSeen(true);
          onSubmitted?.(run);
        }, SENT_MS);
      },
    });
  }, [mutate, instanceId, confirm, summary, onSubmitted]);
  const sent = submit.isSuccess && !seen;
  return {
    send,
    /** An audit with nothing missing finishes when it is sent in; everything else goes for approval. */
    label: finishes ? 'Submit audit' : 'Submit for approval',
    pending: submit.isPending,
    /** It went in a moment ago, and the button still says so. */
    sent,
    /** The submit button stays through both, though the run already counts as handed in. */
    sending: submit.isPending || sent,
    failed: submit.isError && !submit.isPending,
    errorText: errorMessage(submit.error, "Couldn't reach the server."),
  };
};

export type SubmitRun = ReturnType<typeof useSubmitRun>;
