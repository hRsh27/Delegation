import { describe, expect, it } from 'vitest';
import { isDismissed, parseDismissal, reminderLabel, reminderRows, reminderTone, reminderTotals } from './reminders';
import type { NavBadgeMap } from './useNavBadges';

const badges = (over: Partial<NavBadgeMap> = {}): NavBadgeMap => ({
  '/tickets': { due: 0, overdue: 0 },
  '/tasks': { due: 0, overdue: 0 },
  '/todo': { due: 0, overdue: 0 },
  '/checklists': { due: 0, overdue: 0 },
  ...over,
});

describe('reminder totals and tone', () => {
  it('adds every module together', () => {
    expect(reminderTotals(badges({ '/tickets': { due: 2, overdue: 1 }, '/todo': { due: 1, overdue: 3 } }))).toEqual({ due: 3, overdue: 4 });
  });

  it('puts overdue first, then open work, else nothing', () => {
    expect(reminderTone({ overdue: 1, due: 5 })).toBe('overdue');
    expect(reminderTone({ overdue: 0, due: 2 })).toBe('open');
    expect(reminderTone({ overdue: 0, due: 0 })).toBeNull();
  });

  it('writes a short label', () => {
    expect(reminderLabel({ overdue: 2, due: 1 })).toBe('2 overdue · 1 open item');
    expect(reminderLabel({ overdue: 0, due: 3 })).toBe('3 open items');
  });
});

describe('reminderRows', () => {
  it('lists only modules with work, most overdue first', () => {
    const rows = reminderRows(badges({ '/tasks': { due: 4, overdue: 0 }, '/checklists': { due: 0, overdue: 2 } }));
    expect(rows.map((r) => r.to)).toEqual(['/checklists', '/tasks']);
  });
});

describe('dismissal', () => {
  const dismissal = { day: '2026-12-06', overdue: 2, due: 3 };

  it('stays hidden the same day while nothing new arrives', () => {
    expect(isDismissed(dismissal, '2026-12-06', { overdue: 1, due: 3 })).toBe(true);
  });

  it('comes back when something new is overdue', () => {
    expect(isDismissed(dismissal, '2026-12-06', { overdue: 3, due: 3 })).toBe(false);
  });

  it('comes back the next day', () => {
    expect(isDismissed(dismissal, '2026-12-07', { overdue: 0, due: 1 })).toBe(false);
  });

  it('ignores broken saved values', () => {
    expect(parseDismissal('not json')).toBeNull();
    expect(parseDismissal('{"day":1}')).toBeNull();
    expect(parseDismissal(JSON.stringify(dismissal))).toEqual(dismissal);
  });
});
