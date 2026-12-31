import type { ChecklistInstance } from '../../api/checklistInstances';

type StageFields = Pick<ChecklistInstance, 'verificationStatus' | 'approvalStage' | 'hodApprovedAt'>;

/** Where a waiting run stands with the department head. Only a run from before a head's approval was final can be approved by them and still wait. */
export const stageNote = (run: StageFields): string | null => {
  if (run.verificationStatus !== 'PENDING_APPROVAL') return null;
  if (run.approvalStage === 'HOD') return 'With head';
  return run.hodApprovedAt ? 'Head approved' : null;
};
