import { describe, expect, it } from 'vitest';
import { auditResultOf, cutText } from './auditResult';
import type { ChecklistInstanceItem } from '../../../../api/checklistInstances';

const question = (id: string, booleanAnswer: 'YES' | 'NO', over: Partial<ChecklistInstanceItem> = {}) => ({
  id, label: `Question ${id}`, itemType: 'YES_NO', isDone: true, isNotApplicable: false, booleanAnswer, acceptableAnswers: ['YES'], images: [], submissions: [], ...over,
} as unknown as ChecklistInstanceItem);

describe('auditResultOf', () => {
  it('adds up the marks and names the questions that lost some, by their number', () => {
    const { marks, cut } = auditResultOf({ items: [question('a', 'YES'), question('b', 'NO'), question('c', 'YES', { isNotApplicable: true })] });
    expect(marks).toEqual({ earned: 1, max: 2, pct: 50 });
    expect(cut).toEqual([{ id: 'b', number: 2, label: 'Question b', earned: 0, max: 1 }]);
  });

  it('says it in words', () => {
    expect(cutText([])).toBe('Full marks on every question');
    expect(cutText(auditResultOf({ items: [question('a', 'NO')] }).cut)).toBe('1 question lost marks');
    expect(cutText(auditResultOf({ items: [question('a', 'NO'), question('b', 'NO')] }).cut)).toBe('2 questions lost marks');
  });
});
