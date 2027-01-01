import { describe, expect, it } from 'vitest';
import type { PersonStatus } from '../../../api/exceptions';
import { personLine } from './personLine';

const NOBODY: PersonStatus = {
  userId: 'a', name: 'A', avatarUrl: null, role: 'USER', departmentName: null, storeName: null, level: 'red', dueToday: 0, submittedRuns: 0, missedRuns: 0, notStartedRuns: 0, inProgressRuns: 0,
  toSubmitRuns: 0, draftRuns: 0, sentBackRuns: 0, closingSoon: 0, overdueTickets: 0, openTickets: 0, overdueDelegations: 0, openDelegations: 0, missedStreak: 0, lastRemindedAt: null,
};

describe('personLine', () => {
  it('says nothing is late for someone on track', () => {
    expect(personLine(undefined)).toBe('Nothing late');
    expect(personLine(NOBODY)).toBe('Nothing late');
  });

  it('names the two most important things, late ones first', () => {
    expect(personLine({ ...NOBODY, overdueTickets: 1, notStartedRuns: 1, inProgressRuns: 1 })).toBe('1 late ticket, 2 checklists left');
    expect(personLine({ ...NOBODY, missedRuns: 1, overdueTickets: 2, overdueDelegations: 1, toSubmitRuns: 1 })).toBe('1 checklist missed, 2 late tickets');
  });
});
