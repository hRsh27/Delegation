import { orgDayKey } from '../checklist/orgTime';
import { dayFromKey, dayText } from '../../lib/dayText';
import { yearIsClear } from './sentTime';
import { DAY_MS } from './verificationModel';

const WEEKDAY_FMT = new Intl.DateTimeFormat(undefined, { weekday: 'long', timeZone: 'UTC' });
const DAY_FMT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const DAY_YEAR_FMT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const NEAR_DAYS: Record<number, string> = { 0: 'Today', 1: 'Yesterday' };

export const dayHeading = (dayKey: string, today: string): { label: string; detail: string } => {
  const day = new Date(`${dayKey}T00:00:00.000Z`);
  const now = Date.parse(`${today}T00:00:00.000Z`);
  const daysAgo = Math.round((now - day.getTime()) / DAY_MS);
  return {
    label: NEAR_DAYS[daysAgo] ?? WEEKDAY_FMT.format(day),
    detail: (yearIsClear(day.getTime(), now) ? DAY_FMT : DAY_YEAR_FMT).format(day),
  };
};

/** "Yesterday, Thu 31 Dec" near today, and "Wed 30 Dec" before that. */
export const dayTitle = (dayKey: string, today: string): string => {
  const near = NEAR_DAYS[Math.round((Date.parse(today) - Date.parse(dayKey)) / DAY_MS)];
  return [near, dayText(dayFromKey(dayKey))].filter(Boolean).join(', ');
};

export const isMultiDay = (instance: { periodStart: string; periodEnd: string }): boolean =>
  Date.parse(instance.periodEnd) - Date.parse(instance.periodStart) > DAY_MS;

export const reviewDayOf = (instance: { periodStart: string; periodEnd: string; submittedAt?: string | null }): string =>
  isMultiDay(instance) && instance.submittedAt ? orgDayKey(Date.parse(instance.submittedAt)) : instance.periodStart.slice(0, 10);
