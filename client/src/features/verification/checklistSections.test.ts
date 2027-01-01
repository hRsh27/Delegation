import { describe, expect, it } from 'vitest';
import { dayTitle, reviewDayOf } from './checklistSections';

const TODAY = '2026-12-07';

const day = (key: string, days = 1) => {
  const start = Date.parse(`${key}T00:00:00.000Z`);
  return { periodStart: new Date(start).toISOString(), periodEnd: new Date(start + days * 86_400_000).toISOString() };
};

describe('reviewDayOf', () => {
  it('files a daily run under its own day, even when it was sent the next day', () => {
    expect(reviewDayOf({ ...day('2026-12-05'), submittedAt: '2026-12-06T08:00:00.000Z' })).toBe('2026-12-05');
  });

  it('files a longer run under the org day it was sent', () => {
    expect(reviewDayOf({ ...day('2026-11-30', 7), submittedAt: '2026-12-05T20:00:00.000Z' })).toBe('2026-12-06');
  });

  it('falls back to the first day when a longer run was never sent', () => {
    expect(reviewDayOf({ ...day('2026-11-30', 7), submittedAt: null })).toBe('2026-11-30');
  });
});

describe('dayTitle', () => {
  it('names the days near today and gives the date of the rest', () => {
    expect(dayTitle('2026-12-07', TODAY)).toBe('Today, Mon 7 Dec');
    expect(dayTitle('2026-12-06', TODAY)).toBe('Yesterday, Sun 6 Dec');
    expect(dayTitle('2026-12-04', TODAY)).toBe('Fri 4 Dec');
  });
});
