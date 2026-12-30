import { describe, expect, it } from 'vitest';
import { decisionTime } from './leaveDisplay';

const decideBy = '2026-12-30T05:00:00.000Z';
const at = (iso: string) => Date.parse(iso);

describe('decisionTime', () => {
  it('counts down while a request waits, and says how late it is after a day', () => {
    const waiting = { status: 'PENDING' as const, decideBy, decidedAt: null };
    expect(decisionTime(waiting, at('2026-12-30T00:00:00Z'))).toEqual({ late: false, text: '5 h left' });
    expect(decisionTime(waiting, at('2026-12-30T04:40:00Z'))).toEqual({ late: false, text: '20 min left' });
    expect(decisionTime(waiting, at('2026-12-31T09:00:00Z'))).toEqual({ late: true, text: 'Late by 1 day 4 h' });
  });

  it('keeps a late decision marked, and says nothing about one made in time', () => {
    const decided = (decidedAt: string | null) => decisionTime({ status: 'APPROVED', decideBy, decidedAt }, at('2027-01-05T00:00:00Z'));
    expect(decided('2026-12-30T08:00:00.000Z')).toEqual({ late: true, text: 'Decided 3 h late' });
    expect(decided('2026-12-30T04:00:00.000Z')).toBeNull();
    expect(decided(null)).toBeNull();
  });

  it("says nothing about a colleague's leave", () => {
    expect(decisionTime({ status: 'APPROVED', decideBy: null, decidedAt: null }, 0)).toBeNull();
  });
});
