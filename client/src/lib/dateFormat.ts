/**
 * The app's one way to write a date and a time: "20 Dec", "6:00 PM", "20 Dec, 6:00 PM".
 * Built by hand, not from the browser locale, so a phone set to 24-hour or US order shows the same
 * text in a list as in the picker that set it.
 *
 * The `Utc` variants read the date's UTC fields: checklist periods are stored as UTC midnights (or
 * already shifted into the organisation's clock), so reading local fields would move them a day.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

interface Fields { day: number; month: number; year: number; hours: number; minutes: number }

const local = (d: Date): Fields => ({ day: d.getDate(), month: d.getMonth(), year: d.getFullYear(), hours: d.getHours(), minutes: d.getMinutes() });
const utc = (d: Date): Fields => ({ day: d.getUTCDate(), month: d.getUTCMonth(), year: d.getUTCFullYear(), hours: d.getUTCHours(), minutes: d.getUTCMinutes() });

const dayMonth = (f: Fields) => `${f.day} ${MONTHS[f.month]}`;
const clock = (f: Fields) => `${f.hours % 12 === 0 ? 12 : f.hours % 12}:${String(f.minutes).padStart(2, '0')} ${f.hours < 12 ? 'AM' : 'PM'}`;
/** "20 Dec" this year, "20 Dec 2025" any other year. */
const dayMonthYear = (f: Fields) => (f.year === new Date().getFullYear() ? dayMonth(f) : `${dayMonth(f)} ${f.year}`);

export const formatDayMonth = (d: Date): string => dayMonth(local(d));
export const formatClock12 = (d: Date): string => clock(local(d));
export const formatDayTime = (d: Date): string => `${dayMonth(local(d))}, ${clock(local(d))}`;
/** Day and month, with the year only when it is not this year. */
export const formatDayMonthYear = (d: Date): string => dayMonthYear(local(d));
export const formatDayYearTime = (d: Date): string => `${dayMonthYear(local(d))}, ${clock(local(d))}`;

export const formatDayMonthUtc = (d: Date): string => dayMonth(utc(d));
export const formatDayMonthYearUtc = (d: Date): string => dayMonthYear(utc(d));
export const formatDayTimeUtc = (d: Date): string => `${dayMonth(utc(d))}, ${clock(utc(d))}`;
