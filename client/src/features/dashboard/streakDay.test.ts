import { describe, expect, it } from 'vitest';
import { boxScore, dayFixLink, type ModuleDayStat } from './streakDay';

describe('boxScore', () => {
  it('rounds to a whole number', () => {
    expect(boxScore(45.7, 90)).toBe(46);
    expect(boxScore(92.4, 90)).toBe(92);
    expect(boxScore(0, 90)).toBe(0);
  });

  it('never rounds a missed day up to its goal', () => {
    expect(boxScore(89.6, 90)).toBe(89);
    expect(boxScore(99.9, 100)).toBe(99);
  });
});

describe('dayFixLink', () => {
  const missed: ModuleDayStat = { module: 'checklist', due: 4, done: 1, open: 3, late: 0, pct: 25 };
  const context = { userId: 'u1', day: '2026-12-18', today: '2026-12-30', canSeeHistory: true, canSeeMissed: false };

  it('opens the checklists missed on an earlier day for Admin and PC only', () => {
    expect(dayFixLink(missed, context)).toBeNull();
    expect(dayFixLink(missed, { ...context, canSeeMissed: true })?.href).toContain('/checklists/history');
  });

  it("opens today's for everyone", () => {
    expect(dayFixLink(missed, { ...context, day: context.today })?.href).toBe('/checklists');
  });
});
