import { clockText } from './dayText';

/** All day, or the half before or after the split time in Settings. */
export type DayPart = 'FULL' | 'FIRST_HALF' | 'SECOND_HALF';

export const DEFAULT_HALF_DAY_TIME = '14:00';

export const DAY_PARTS = [
  { value: 'FULL', label: 'Full day' },
  { value: 'FIRST_HALF', label: 'First half' },
  { value: 'SECOND_HALF', label: 'Second half' },
] as const satisfies readonly { value: DayPart; label: string }[];

/** A leave or holiday without one is for the whole day. */
export const isHalfDay = (part: DayPart | undefined): part is 'FIRST_HALF' | 'SECOND_HALF' => !!part && part !== 'FULL';

/** "first half" or "second half", or nothing for a whole day. */
export const halfText = (part: DayPart | undefined): string | null => {
  if (!isHalfDay(part)) return null;
  return part === 'FIRST_HALF' ? 'first half' : 'second half';
};

const timeText = (time: string) => {
  const [hour, minute] = time.split(':').map(Number);
  return clockText(new Date(2000, 0, 1, hour, minute));
};

/** "until 2:00 pm" or "from 2:00 pm". */
export const halfHours = (part: 'FIRST_HALF' | 'SECOND_HALF', halfDayTime: string): string =>
  `${part === 'FIRST_HALF' ? 'until' : 'from'} ${timeText(halfDayTime)}`;
