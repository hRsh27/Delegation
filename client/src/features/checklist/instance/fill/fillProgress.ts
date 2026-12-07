import type { ChecklistInstanceItem } from '../../../../api/checklistInstances';
import { itemFlags } from '../reviewFlags';
import { passingPhotos } from '../../photoQuality';

export interface FillProgress {
  done: number;
  total: number;
  left: number;
  overdue: boolean;
  people: { done: number; total: number } | null;
  photosMissing: PhotosMissing;
}

export interface PhotosMissing {
  count: number;
  firstId: string | null;
}

const conditionalPhotoOwed = (item: ChecklistInstanceItem): boolean => {
  if (item.isNotApplicable) return false;
  if (item.itemType !== 'YES_NO' && item.itemType !== 'PASS_FAIL') return false;
  const answer = item.booleanAnswer;
  if (answer !== 'YES' && answer !== 'NO') return false;
  const actions = (answer === 'YES' ? item.yesActions : item.noActions) ?? [];
  const photoRequiredAnyway = answer === 'YES' && (item.noActions ?? []).includes('REQUIRE_PHOTO');
  if (!actions.includes('REQUIRE_PHOTO') && !photoRequiredAnyway) return false;
  const images = (item.images ?? []).filter((img) => img.purpose === `CONDITIONAL_${answer}`);
  const clear = passingPhotos(images);
  const qualifying = item.requiresLivePhoto ? clear.filter((img) => img.captureMethod === 'LIVE').length : clear.length;
  return qualifying < 1;
};

export const photosMissingOf = (items: readonly ChecklistInstanceItem[]): PhotosMissing => {
  let count = 0;
  let firstId: string | null = null;
  for (const item of items) {
    if (!item.isDone) continue;
    const flags = itemFlags(item);
    if (flags.waived) continue;
    if (!flags.missingPhotos && !conditionalPhotoOwed(item)) continue;
    count += 1;
    if (firstId === null) firstId = item.id;
  }
  return { count, firstId };
};

export const auditPeopleProgress = (items: ChecklistInstanceItem[]): FillProgress['people'] => {
  const audits = items.filter((i) => i.itemType === 'AUDIT' && !i.isNotApplicable);
  if (!audits.length) return null;
  let done = 0;
  let total = 0;
  for (const item of audits) {
    for (const s of item.submissions) {
      total += 1;
      if (s.isDone || s.isNotApplicable) done += 1;
    }
  }
  return total > 0 ? { done, total } : null;
};
