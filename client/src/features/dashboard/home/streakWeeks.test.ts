import { describe, expect, it } from 'vitest';
import type { StreakDay } from '../useStreak';
import { streakWeeks } from './streakWeeks';

const day = (date: string, value: number | null) => ({ date, label: '', value }) as StreakDay;

describe('streakWeeks', () => {
  const cells = streakWeeks({
    days: [day('2026-12-07', 96), day('2026-12-15', 89.6), day('2026-12-25', null), day('2026-12-30', null), day('2027-01-01', 40)],
    goal: 90,
    today: '2027-01-01',
    holidays: new Set(['2026-12-25']),
  });
  const on = (date: string) => cells.find((c) => c.date === date);

  it('runs four whole weeks from a Monday to this Sunday', () => {
    expect(cells).toHaveLength(28);
    expect(cells[0].date).toBe('2026-12-07');
    expect(cells[27].date).toBe('2027-01-03');
  });

  it('marks each day by its goal', () => {
    expect(on('2026-12-07')).toMatchObject({ state: 'met', note: '96%' });
    expect(on('2026-12-15')).toMatchObject({ state: 'missed', note: '89%' });
    expect(on('2027-01-01')).toMatchObject({ state: 'open', note: 'Today' });
    expect(on('2027-01-02')).toMatchObject({ state: 'future', note: '' });
  });

  it('says why a day has no score', () => {
    expect(on('2026-12-25')?.note).toBe('Holiday');
    expect(on('2026-12-13')?.note).toBe('Off');
    expect(on('2026-12-30')?.note).toBe('–');
  });
});
