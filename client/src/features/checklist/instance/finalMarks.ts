import type { ChecklistInstance } from '../../../api/checklistInstances';
import { getInstanceView } from '../checklistDisplay';
import { totalPoints, type PointsTally } from '../pointsScore';

/** The marks an audit ended with: none at all for a missed one that counts. Null until it is sent in: a photo still owed can change them. */
export const finalMarks = (run: ChecklistInstance, now: number): PointsTally | null => {
  if (run.scoresZero) return { ...totalPoints(run.items), earned: 0, pct: 0 };
  return getInstanceView(run, now).chipStatus === 'completed' ? totalPoints(run.items) : null;
};
