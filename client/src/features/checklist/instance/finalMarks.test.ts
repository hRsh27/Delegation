import { describe, expect, it } from 'vitest';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { finalMarks } from './finalMarks';

const run = (extra: Partial<ChecklistInstance>) => ({
  recurrence: 'DAILY', scoringMode: 'POINTS', periodStart: '2026-12-29T00:00:00.000Z', periodEnd: '2026-12-30T00:00:00.000Z',
  items: ['YES', 'NO'].map((booleanAnswer) => ({ itemType: 'YES_NO', isDone: true, booleanAnswer, acceptableAnswers: ['YES'], images: [] })),
  ...extra,
}) as unknown as ChecklistInstance;

describe('finalMarks', () => {
  const now = Date.parse('2026-12-29T08:00:00.000Z');
  it('gives the marks of an audit that was sent in', () => {
    expect(finalMarks(run({ verificationStatus: 'APPROVED' }), now)).toMatchObject({ earned: 1, max: 2, pct: 50 });
  });
  it('gives none before that, even with every answer in', () => {
    expect(finalMarks(run({ verificationStatus: 'NOT_SUBMITTED' }), now)).toBeNull();
  });
  it('gives a missed one that counts 0, whatever was answered', () => {
    expect(finalMarks(run({ verificationStatus: 'NOT_SUBMITTED', scoresZero: true }), now)).toEqual({ earned: 0, max: 2, pct: 0 });
  });
});
