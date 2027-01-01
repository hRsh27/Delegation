import { isFinishedOnMarks } from '../checklist/pointsScore';
import type { Role } from '../../api/auth';
import type { ChecklistInstance } from '../../api/checklistInstances';

/** What became of a response this viewer has nothing left to decide on. */
export type ResponseState = 'approved' | 'submitted' | 'sent_back' | 'with_head' | 'with_pc' | 'with_admin' | 'missed';

export const responseStateOf = (run: Pick<ChecklistInstance, 'verificationStatus' | 'approvalStage' | 'scoringMode' | 'verifiedAt' | 'isMissed'>, viewer?: Role): ResponseState => {
  const { verificationStatus, approvalStage } = run;
  if (isFinishedOnMarks(run)) return 'submitted';
  if (verificationStatus === 'APPROVED') return 'approved';
  if (verificationStatus === 'REJECTED') return 'sent_back';
  if (run.isMissed && verificationStatus === 'NOT_SUBMITTED') return 'missed';
  if (approvalStage === 'HOD') return 'with_head';
  // A PC is never left waiting on the PC: what they can't decide themselves, such as a PC's own checklist, is Admin's.
  return viewer === 'PC' ? 'with_admin' : 'with_pc';
};

export const isUndecided = (state: ResponseState): boolean => state === 'with_head' || state === 'with_pc' || state === 'with_admin';
