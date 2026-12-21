import type { ChecklistInstanceItem } from '../../api/checklistInstances';

/** A rating question that asks for photos scores each photo, and the scores count up into one bar. */
export const ratesEachPhoto = (item: Pick<ChecklistInstanceItem, 'itemType' | 'requiredImageCount'>): boolean =>
  item.itemType === 'RATING' && item.requiredImageCount > 0;
