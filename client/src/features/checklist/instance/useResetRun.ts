import { useConfirm } from '@/components/confirmDialog';
import { useResetChecklistRunMutation } from '../hook';
import { runNoun } from '../pointsScore';
import type { ChecklistInstance } from '../../../api/checklistInstances';

/** Anything to wipe: an answer, N/A, remark or photo on a question, or the run was already submitted. */
export const runHasResponses = (instance: ChecklistInstance): boolean =>
  instance.verificationStatus !== 'NOT_SUBMITTED'
  || instance.items.some((item) => item.isDone || item.isNotApplicable || !!item.remarks?.trim() || item.images.length > 0);

/**
 * One-click reset of a run's responses, behind a danger confirm: Admin/PC on any run, or the person filling it
 * (`ownRun`) to start their own run over before submitting.
 */
export const useResetRun = () => {
  const confirm = useConfirm();
  const reset = useResetChecklistRunMutation();

  const run = async (instance: ChecklistInstance, ownRun = false) => {
    const submitted = instance.verificationStatus !== 'NOT_SUBMITTED';
    const ok = await confirm({
      title: ownRun ? `Start this ${runNoun(instance)} over?` : 'Reset all answers?',
      description: ownRun
        ? "Every answer, remark, N/A mark and photo you added is cleared, and it goes back to Not started so you can fill it in again. This can't be undone."
        : `Every answer, remark, N/A mark and photo on this run is removed${submitted ? ', even though it was submitted' : ''}, and it goes back to Not started. The people on it fill it in again. This can't be undone; the reset is kept in the audit log.`,
      confirmLabel: 'Reset answers',
      cancelLabel: 'Keep them',
      variant: 'danger',
    });
    if (ok) reset.mutate(instance.id);
  };

  return { run, isPending: reset.isPending };
};
