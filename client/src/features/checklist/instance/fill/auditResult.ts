import type { ChecklistInstance } from '../../../../api/checklistInstances';
import { itemPoints, lostMarks, totalPoints, type PointsTally } from '../../pointsScore';

export interface CutQuestion {
  id: string;
  number: number;
  label: string;
  earned: number;
  max: number;
}

export interface AuditResult {
  marks: PointsTally;
  /** The questions that lost marks, in the order they were asked. */
  cut: CutQuestion[];
}

export const auditResultOf = (run: Pick<ChecklistInstance, 'items'>): AuditResult => ({
  marks: totalPoints(run.items),
  cut: run.items.flatMap((item, index) => {
    const points = itemPoints(item);
    return points && lostMarks(item) ? [{ id: item.id, number: index + 1, label: item.label, earned: points.earned, max: points.max }] : [];
  }),
});

/** "1 question lost marks", or that every mark was kept. */
export const cutText = (cut: readonly CutQuestion[]): string =>
  (cut.length === 0 ? 'Full marks on every question' : cut.length === 1 ? '1 question lost marks' : `${cut.length} questions lost marks`);
