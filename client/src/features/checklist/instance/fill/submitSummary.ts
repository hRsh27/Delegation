import type { ChecklistInstance } from '../../../../api/checklistInstances';
import { displayTitle } from '../../checklistDisplay';
import { finishesOnMarks, isPointsScored, marksText } from '../../pointsScore';
import { auditResultOf, cutText } from './auditResult';

export type SubmitSummary = { title: string; description: string };

/** What the person is asked before a run goes in, and what happens to it next. */
export const submitSummaryOf = (run: Pick<ChecklistInstance, 'title' | 'items' | 'scoringMode'> & { rejectionCount?: number }): SubmitSummary => {
  const na = run.items.filter((i) => i.isNotApplicable).length;
  const answered = run.items.length - na;
  const title = `Submit "${displayTitle(run.title)}"?`;
  if (isPointsScored(run)) {
    const { marks, cut } = auditResultOf(run);
    const next = finishesOnMarks(run) ? '' : run.rejectionCount ? ' It goes back to the reviewer for approval.' : ' Someone has an item missing, so it goes for approval.';
    const score = marks.pct === null ? '' : `${marksText(marks.earned)} of ${marksText(marks.max)} marks (${marks.pct}%). ${cutText(cut)}.`;
    return { title, description: `${score}${next} You can still change an answer for 30 minutes.`.trim() };
  }
  return {
    title,
    description: `${answered} ${answered === 1 ? 'question' : 'questions'} answered${na ? `, ${na} not applicable` : ''}. It goes to its reviewers for approval. You have 30 minutes to take it back yourself if you spot a mistake.`,
  };
};
