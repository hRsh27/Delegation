import { describe, expect, it } from 'vitest';
import { submitSummaryOf } from './submitSummary';
import type { ChecklistInstanceItem } from '../../../../api/checklistInstances';

const question = (booleanAnswer: 'YES' | 'NO') => ({
  id: booleanAnswer, label: 'Floor clean?', itemType: 'YES_NO', isDone: true, isNotApplicable: false, booleanAnswer, acceptableAnswers: ['YES'], images: [], submissions: [],
} as unknown as ChecklistInstanceItem);

describe('submitSummaryOf', () => {
  const run = { title: 'Store audit', items: [question('YES'), question('NO')] };

  it('tells an audit its marks before it goes in', () => {
    expect(submitSummaryOf({ ...run, scoringMode: 'POINTS' }).description)
      .toBe('1 of 2 marks (50%). 1 question lost marks. You can still change an answer for 30 minutes.');
  });

  it('tells an audit a reviewer sent back that it goes for approval again', () => {
    expect(submitSummaryOf({ ...run, scoringMode: 'POINTS', rejectionCount: 1 }).description).toContain('It goes back to the reviewer for approval.');
  });

  it('tells a checklist it goes to its reviewers', () => {
    expect(submitSummaryOf({ ...run, scoringMode: 'RULE' }).description).toContain('2 questions answered. It goes to its reviewers for approval.');
  });
});
