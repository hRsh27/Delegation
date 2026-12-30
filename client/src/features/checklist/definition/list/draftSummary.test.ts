import { describe, expect, it } from 'vitest';
import { draftSummary } from './draftSummary';

describe('draftSummary', () => {
  it('reads what is filled in so far and counts only questions with words in them', () => {
    expect(draftSummary({
      payload: { recurrence: 'WEEKLY', scoringMode: 'POINTS', storeIds: ['s1'], occurrenceDays: [1], activeWeekdays: [], endDate: '', itemDrafts: [{ label: 'Floor clean' }, { label: ' ' }] },
    })).toEqual({
      schedule: { recurrence: 'WEEKLY', scoringMode: 'POINTS', activeWeekdays: [], occurrenceDays: [1], endDate: null },
      storeIds: ['s1'],
      questionCount: 1,
    });
  });
  it('stays safe with an empty or old draft', () => {
    expect(draftSummary({ payload: {} })).toMatchObject({ schedule: { recurrence: 'DAILY', scoringMode: 'RULE' }, storeIds: [], questionCount: 0 });
    expect(draftSummary({ payload: { recurrence: 'HOURLY', storeIds: 'x', itemDrafts: [null, 'a'] } })).toMatchObject({ schedule: { recurrence: 'DAILY' }, storeIds: [], questionCount: 0 });
  });
});
