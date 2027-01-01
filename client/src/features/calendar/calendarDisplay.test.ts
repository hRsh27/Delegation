import { describe, expect, it } from 'vitest';
import { CALENDAR_KINDS, buildMonthGrid, defaultDueFor, showingText } from './calendarDisplay';

describe('calendar', () => {
  it('starts the month on a Sunday and fills six weeks', () => {
    const grid = buildMonthGrid(2027, 0);
    expect(grid).toHaveLength(42);
    expect(grid[0].toDateString()).toBe(new Date(2026, 11, 27).toDateString());
    expect(grid[41].toDateString()).toBe(new Date(2027, 1, 6).toDateString());
  });

  it('offers a due time that is still to come, and none for a past day', () => {
    const noon = new Date(2027, 0, 1, 12).getTime();
    const night = new Date(2027, 0, 1, 20).getTime();
    const day = new Date(2027, 0, 1);
    expect(defaultDueFor(day, noon)).toEqual(new Date(2027, 0, 1, 18));
    expect(defaultDueFor(day, night)).toEqual(new Date(2027, 0, 1, 21));
    expect(defaultDueFor(new Date(2026, 11, 31), noon)).toBeUndefined();
  });

  it('says what is showing', () => {
    expect(showingText(new Set())).toBe('Showing all');
    expect(showingText(new Set(CALENDAR_KINDS.filter((k) => k !== 'event')))).toBe('Showing events only');
    expect(showingText(new Set(['todo', 'event']))).toBe('Showing 3 of 5 kinds');
    expect(showingText(new Set(CALENDAR_KINDS))).toBe('Nothing is showing');
  });
});
