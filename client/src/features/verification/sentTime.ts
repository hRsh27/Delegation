import { formatDayTime } from '../../lib/dateFormat';
import { formatDateTime } from '../checklist/checklistDisplay';
import { DAY_MS } from './verificationModel';

const YEAR_IS_CLEAR_DAYS = 180;

/** Near enough that day and month say it all. Last week stays short after new year too. */
export const yearIsClear = (from: number, now: number): boolean => Math.abs(now - from) < YEAR_IS_CLEAR_DAYS * DAY_MS;

/** When a run was sent in, with the year only when it was long ago. */
export const sentTime = (iso: string, now = Date.now()): string =>
  yearIsClear(Date.parse(iso), now) ? formatDayTime(new Date(iso)) : formatDateTime(iso);
