const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const LONG_WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
const MONTH = new Intl.DateTimeFormat(undefined, { month: 'short' });
const LONG_MONTH = new Intl.DateTimeFormat(undefined, { month: 'long' });

/** A YYYY-MM-DD day as midnight on this device. */
export const dayFromKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** A day on this device as YYYY-MM-DD. */
export const keyFromDay = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const monthText = (d: Date) => MONTH.format(d);
/** "January 2027" */
export const monthYearText = (d: Date) => `${LONG_MONTH.format(d)} ${d.getFullYear()}`;
export const weekdayText = (d: Date) => WEEKDAY.format(d);

/** "Mon 4 Jan" */
export const dayText = (d: Date) => `${WEEKDAY.format(d)} ${d.getDate()} ${MONTH.format(d)}`;

/** "Monday 4 January" */
export const longDayText = (d: Date) => `${LONG_WEEKDAY.format(d)} ${d.getDate()} ${LONG_MONTH.format(d)}`;

/** "Mon 4 to Wed 6 Jan", naming the month once when both days share it. */
export const dayRangeText = (fromKey: string, toKey: string): string => {
  const from = dayFromKey(fromKey);
  const to = dayFromKey(toKey);
  if (fromKey === toKey) return dayText(from);
  const sameMonth = from.getMonth() === to.getMonth() && from.getFullYear() === to.getFullYear();
  return `${sameMonth ? `${WEEKDAY.format(from)} ${from.getDate()}` : dayText(from)} to ${dayText(to)}`;
};

/** "4:05 pm" */
export const clockText = (d: Date) => `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'am' : 'pm'}`;

/** "Today, 4:05 pm" or "Wed 30 Dec, 9:40 pm" */
export const momentText = (d: Date, now: number) => `${d.toDateString() === new Date(now).toDateString() ? 'Today' : dayText(d)}, ${clockText(d)}`;
