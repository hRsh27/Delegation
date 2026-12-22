import type { ChecklistScoringMode } from '../../../../api/checklistDefinitions';

export const SCORING_HINT: Record<ChecklistScoringMode, string> = {
  RULE: 'Each answer is judged against what you marked good.',
  POINTS: 'Ratings are added up into a percentage of the points on offer.',
};

export const SCORING_OPTIONS: { value: ChecklistScoringMode; label: string; shortLabel?: string }[] = [
  { value: 'RULE', label: 'Good answers' },
  { value: 'POINTS', label: 'Points out of 100', shortLabel: 'Points /100' },
];
