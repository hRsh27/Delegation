/**
 * The app's one way to write a date and a time: "20 Dec", "6:00 PM", "20 Dec, 6:00 PM".
 * Built by hand, not from the browser locale, so a phone set to 24-hour or US order shows the same
 * text in a list as in the picker that set it.
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export const formatDayMonth = (d: Date): string => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

export const formatClock12 = (d: Date): string => {
  const h = d.getHours();
  return `${h % 12 === 0 ? 12 : h % 12}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export const formatDayTime = (d: Date): string => `${formatDayMonth(d)}, ${formatClock12(d)}`;
