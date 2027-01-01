import { dayFromKey, keyFromDay } from '../../../lib/dayText';
import { boxScore, dayState, type DayState } from '../streakDay';
import type { StreakDay } from '../useStreak';

const WEEKS = 4;
const SUNDAY = 0;

const addDays = (key: string, n: number) => {
  const day = dayFromKey(key);
  day.setDate(day.getDate() + n);
  return keyFromDay(day);
};

export interface StreakCell {
  date: string;
  isToday: boolean;
  state: DayState | 'future';
  /** Under the day's number: its score, or why it has none. */
  note: string;
  /** Its place in the days loaded, so its details can open. */
  index: number;
}

interface StreakWeeksInput {
  days: readonly StreakDay[];
  goal: number;
  today: string;
  /** Days the whole company is off. */
  holidays: ReadonlySet<string>;
}

const cellNote = (value: number | null, goal: number, date: string, holidays: ReadonlySet<string>) => {
  if (value !== null) return `${boxScore(value, goal)}%`;
  if (holidays.has(date)) return 'Holiday';
  return dayFromKey(date).getDay() === SUNDAY ? 'Off' : '–';
};

/** Four whole weeks, Monday to Sunday, ending with this one. */
export const streakWeeks = ({ days, goal, today, holidays }: StreakWeeksInput): StreakCell[] => {
  const sinceMonday = (dayFromKey(today).getDay() + 6) % 7;
  const first = addDays(today, -sinceMonday - (WEEKS - 1) * 7);
  return Array.from({ length: WEEKS * 7 }, (_, i) => {
    const date = addDays(first, i);
    const index = days.findIndex((d) => d.date === date);
    const isToday = date === today;
    if (date > today) return { date, isToday, state: 'future', note: holidays.has(date) ? 'Holiday' : '', index };
    const value = days[index]?.value ?? null;
    return { date, isToday, state: dayState(value, goal, isToday), note: isToday ? 'Today' : cellNote(value, goal, date, holidays), index };
  });
};
