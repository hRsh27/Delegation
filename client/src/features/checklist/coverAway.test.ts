import { describe, expect, it } from 'vitest';
import { awayWarning, clashingAway } from './coverAway';
import type { CoverAway } from '../../api/approvalCover';

const leave: CoverAway = { from: '2026-12-24', to: '2026-12-28', kind: 'LEAVE' };
const pending: CoverAway = { from: '2027-01-10', to: '2027-01-10', kind: 'LEAVE_PENDING' };
const local = (y: number, m: number, d: number) => new Date(y, m - 1, d);

describe('clashingAway', () => {
  it('keeps only spells that overlap the picked dates, ends included', () => {
    expect(clashingAway([leave, pending], local(2026, 12, 28), local(2027, 1, 2))).toEqual([leave]);
    expect(clashingAway([leave, pending], local(2026, 12, 29), local(2027, 1, 9))).toEqual([]);
  });

  it('starts from today when only an end is picked', () => {
    expect(clashingAway([leave], null, local(2026, 12, 24), local(2026, 12, 21))).toEqual([leave]);
  });

  it('shows every upcoming spell while no dates are picked', () => {
    expect(clashingAway([leave, pending], null, null)).toEqual([leave, pending]);
  });
});

describe('awayWarning', () => {
  it('says nothing when nothing clashes', () => {
    expect(awayWarning('Ravi Kumar', [], true)).toBeNull();
  });

  it('names each spell in date order', () => {
    expect(awayWarning('Ravi Kumar', [pending, leave], true)).toBe(
      'Ravi Kumar is on leave 24 Dec to 28 Dec, and has asked for leave 10 Jan. Covers do not pass on, so your approvals would wait. Pick someone else, or check with them first.',
    );
  });

  it('asks to check dates before any are picked', () => {
    expect(awayWarning('Ravi Kumar', [{ from: '2026-12-24', to: '2026-12-26', kind: 'COVERED' }], false)).toBe(
      'Ravi Kumar has passed their own approvals to someone 24 Dec to 26 Dec. Check that your leave dates do not clash.',
    );
  });
});
