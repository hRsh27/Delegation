import type { ChecklistInstance } from '../../../api/checklistInstances';
import { getInstanceView } from '../checklistDisplay';
import { totalPoints, type PointsTally } from '../pointsScore';

/** The marks an audit ended with, or null until it is sent in: a photo still owed can change them. */
export const finalMarks = (run: ChecklistInstance, now: number): PointsTally | null =>
  (getInstanceView(run, now).chipStatus === 'completed' ? totalPoints(run.items) : null);
