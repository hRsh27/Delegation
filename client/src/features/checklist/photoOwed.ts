import type { ChecklistInstance, ChecklistInstanceItem } from '../../api/checklistInstances';
import { isSubmittedStatus } from './instance/PhotoRemovalContext';
import { itemFlags } from './instance/reviewFlags';

type Run = Pick<ChecklistInstance, 'verificationStatus' | 'items'>;

/** Answered, with its photo still to come. */
export const owesItsPhoto = (item: ChecklistInstanceItem): boolean => item.isDone && !item.waivedAt && itemFlags(item).missingPhotos;

/** The questions of a run still to be submitted that wait for their photo. */
export const owingPhotoIds = (run: Run): ReadonlySet<string> =>
  new Set(isSubmittedStatus(run.verificationStatus) ? [] : run.items.filter(owesItsPhoto).map((item) => item.id));

/** A run's questions as its score reads them: an answer still waiting for its photo is not done. Keep in step with the server's answerPhotoSql.ts. */
export const countedItems = (run: Run): (ChecklistInstanceItem & { photoOwed?: boolean })[] => {
  const owing = owingPhotoIds(run);
  return owing.size === 0 ? run.items : run.items.map((item) => (owing.has(item.id) ? { ...item, isDone: false, photoOwed: true } : item));
};
