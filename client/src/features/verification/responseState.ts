import { isFinishedOnMarks } from '../checklist/pointsScore';
import type { ChecklistInstance } from '../../api/checklistInstances';

/** What became of a response this viewer has nothing left to decide on. */
export type ResponseState = 'approved' | 'submitted' | 'sent_back' | 'with_head' | 'with_pc' | 'missed';

export const responseStateOf = (run: Pick<ChecklistInstance, 'verificationStatus' | 'approvalStage' | 'scoringMode' | 'verifiedAt' | 'isMissed'>): ResponseState => {
  const { verificationStatus, approvalStage } = run;
  if (isFinishedOnMarks(run)) return 'submitted';
  if (verificationStatus === 'APPROVED') return 'approved';
  if (verificationStatus === 'REJECTED') return 'sent_back';
  if (run.isMissed && verificationStatus === 'NOT_SUBMITTED') return 'missed';
  return approvalStage === 'HOD' ? 'with_head' : 'with_pc';
};

export const isUndecided = (state: ResponseState): boolean => state === 'with_head' || state === 'with_pc';
