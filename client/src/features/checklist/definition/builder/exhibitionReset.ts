import type { ChecklistExhibitionReset } from '../../../../api/checklistDefinitions';

const PLAN_AHEAD = "Plan one month at a time: when next month's roster is out, change the rows and apply them to every checklist.";

export const EXHIBITION_RESET_COPY: Record<ChecklistExhibitionReset, { option: string; repeats: string; window: string; note: string; startNext: string }> = {
  EXHIBITION: {
    option: 'Once per exhibition',
    repeats: 'One run per exhibition',
    window: 'Open from the first to the last day of each exhibition',
    note: `Staff get one checklist for each exhibition, open from its first to its last day. It shows on their phones from the exhibition's first day. Answers stay as they are across the run. The next exhibition starts a fresh one, and earlier ones stay in history. ${PLAN_AHEAD}`,
    startNext: 'One checklist for the whole exhibition.',
  },
  DAILY: {
    option: 'Fresh every day',
    repeats: 'A fresh run every exhibition day',
    window: 'Open all day, due by midnight',
    note: `Staff get a fresh checklist on each day of every exhibition, on the weekdays picked above. Holidays and people's own week-offs don't skip it. Each day's checklist is due by midnight and then stays in history. Days between exhibitions have none. ${PLAN_AHEAD}`,
    startNext: 'A fresh checklist every exhibition day.',
  },
};

export const EXHIBITION_RESET_OPTIONS: { value: ChecklistExhibitionReset; label: string }[] = [
  { value: 'EXHIBITION', label: EXHIBITION_RESET_COPY.EXHIBITION.option },
  { value: 'DAILY', label: EXHIBITION_RESET_COPY.DAILY.option },
];
