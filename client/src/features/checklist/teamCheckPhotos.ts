import type { ChecklistInstanceItem, ChecklistInstanceItemSubmission } from '../../api/checklistInstances';

type PhotoRule = Pick<ChecklistInstanceItem, 'requiredImageCount' | 'requiresLivePhoto' | 'auditPhotoOnlyOnMiss'>;
type CheckedPerson = Pick<ChecklistInstanceItemSubmission, 'isDone' | 'isNotApplicable' | 'images'> & { accessories: readonly { checked: boolean }[] };

/** The photos a person's check asks for with these ticks, and how many count so far. Keep in step with the server's teamCheckPhotos.ts. */
export const personPhotos = (rule: PhotoRule, person: Pick<CheckedPerson, 'accessories' | 'images'>) => {
  const waived = !!rule.auditPhotoOnlyOnMiss && person.accessories.every((a) => a.checked);
  const required = waived ? 0 : Math.max(1, rule.requiredImageCount);
  const images = person.images ?? [];
  const have = rule.requiresLivePhoto ? images.filter((img) => img.captureMethod === 'LIVE').length : images.length;
  return { waived, required, have, left: Math.max(required - have, 0) };
};

/** Whether someone already checked still owes a photo. */
export const owesPhoto = (rule: PhotoRule, person: CheckedPerson): boolean =>
  person.isDone && !person.isNotApplicable && personPhotos(rule, person).left > 0;
