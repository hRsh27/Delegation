import { describe, expect, it } from 'vitest';
import { dayHeading } from './checklistSections';
import { sentTime } from './sentTime';

const NEW_YEAR = Date.parse('2027-01-01T06:00:00Z');

describe('dates on the approval cards', () => {
  it('leave the year out for last week, even across new year', () => {
    expect(sentTime('2026-12-29T05:26:00Z', NEW_YEAR)).not.toContain('2026');
    expect(dayHeading('2026-12-28', '2027-01-01').detail).not.toContain('2026');
  });

  it('say the year for one sent long ago', () => {
    expect(sentTime('2026-02-03T05:26:00Z', NEW_YEAR)).toContain('2026');
    expect(dayHeading('2026-02-03', '2027-01-01').detail).toContain('2026');
  });
});
