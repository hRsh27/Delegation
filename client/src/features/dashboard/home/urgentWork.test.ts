import { describe, expect, it } from 'vitest';
import type { WorkRow } from '../../../api/dashboard';
import { workInOrder, workWhen } from './urgentWork';

const now = new Date(2027, 0, 10, 12).getTime();
const at = (day: number, hour = 18) => new Date(2027, 0, day, hour).toISOString();
const row = (id: string, dueAt: string | null, late = false): WorkRow => ({ id, kind: 'ticket', title: id, subtitle: null, dueAt, dueText: null, late, href: '/' });

describe('workInOrder', () => {
  it('starts with the work that is latest and ends with what has no time', () => {
    const groups = [
      { kind: 'ticket' as const, total: 2, rows: [row('soon', at(10)), row('none', null)] },
      { kind: 'delegation' as const, total: 3, rows: [row('late', at(9), true), row('latest', at(5), true), row('later', at(12))] },
    ];
    expect(workInOrder(groups).map((r) => r.id)).toEqual(['latest', 'late', 'soon', 'later', 'none']);
  });
});

describe('workWhen', () => {
  it('says how late work is', () => expect(workWhen(row('a', at(7, 12), true), now)).toBe('3 days late'));
  it('gives the time for work due today', () => expect(workWhen(row('a', at(10)), now)).toBe('Today, 6:00 pm'));
  it('gives the day for later work', () => expect(workWhen(row('a', at(12)), now)).toContain('12'));
  it('uses the checklist closing time', () => expect(workWhen({ ...row('a', null), dueText: 'By 18:00' }, now)).toBe('By 18:00'));
});
