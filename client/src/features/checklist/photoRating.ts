import type { ChecklistInstanceItem } from '../../api/checklistInstances';

/** A rating question that asks for photos: the photos are the evidence, and the question takes one score. */
export const isPhotoRating = (item: Pick<ChecklistInstanceItem, 'itemType' | 'requiredImageCount'>): boolean =>
  item.itemType === 'RATING' && item.requiredImageCount > 0;
