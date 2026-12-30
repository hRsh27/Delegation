import { describe, expect, it } from 'vitest';
import { cadenceRange, withYesterday } from './cadenceWindow';

const TODAY = '2026-12-16';

describe('cadenceRange', () => {
  it('keeps All and Daily to today', () => {
    expect(cadenceRange(undefined, 'day', TODAY)).toEqual({ from: TODAY, to: TODAY });
    expect(cadenceRange('DAILY', 'month', TODAY)).toEqual({ from: '2026-12-01', to: TODAY });
  });

  it('covers the whole period of a longer tab, and what opens early', () => {
    expect(cadenceRange('MONTHLY', 'month', TODAY)).toEqual({ from: '2026-12-01', to: '2027-01-16' });
    expect(cadenceRange('AUDIT', 'month', TODAY)).toEqual(cadenceRange('MONTHLY', 'month', TODAY));
    expect(cadenceRange('QUARTERLY', 'quarter', TODAY)).toEqual({ from: '2026-10-01', to: '2027-01-16' });
    expect(cadenceRange('YEARLY', 'year', '2026-03-10')).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  });

  it('reaches back to one that is late but can still be filled', () => {
    // Monday: last week's checklist may still be open for its late days.
    expect(cadenceRange('WEEKLY', 'week', '2026-12-14').from).toBe('2026-12-11');
    expect(cadenceRange('MONTHLY', 'month', '2027-01-02').from).toBe('2026-12-28');
  });
});

describe('withYesterday', () => {
  it('reaches back to yesterday only when the period has just begun', () => {
    expect(withYesterday({ from: '2027-01-01', to: '2027-01-01' }, '2027-01-01')).toEqual({ from: '2026-12-31', to: '2027-01-01' });
    expect(withYesterday({ from: '2026-12-01', to: TODAY }, TODAY)).toEqual({ from: '2026-12-01', to: TODAY });
  });
});
