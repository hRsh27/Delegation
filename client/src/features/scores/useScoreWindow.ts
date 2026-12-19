import { useMemo } from 'react';
import { defaultWindow, parseDateParam, toDateParam } from '../admin/analytics/analyticsDisplay';
import { useAnalyticsWindow } from '../admin/analytics/useAnalyticsWindow';
import { useOrgToday } from '../checklist/useOrgToday';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const partsOf = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return { y, month: MONTHS[m - 1] ?? '', d };
};

/**
 * "19 Dec", "1 to 19 Dec", "28 Nov to 3 Dec": the year shows only when the window is not all in this year,
 * as in every other date the app writes.
 */
export const windowLabel = (from: string, to: string): string => {
  const a = partsOf(from);
  const b = partsOf(to);
  const yearTail = a.y === b.y && a.y === new Date().getFullYear() ? '' : ` ${b.y}`;
  if (from === to) return `${b.d} ${b.month}${yearTail}`;
  if (a.y !== b.y) return `${a.d} ${a.month} ${a.y} to ${b.d} ${b.month} ${b.y}`;
  if (a.month === b.month) return `${a.d} to ${b.d} ${b.month}${yearTail}`;
  return `${a.d} ${a.month} to ${b.d} ${b.month}${yearTail}`;
};

export const capWindowAtToday = (from: string, to: string, today: string) => {
  const cappedTo = to > today ? today : to;
  const cappedFrom = from > cappedTo ? cappedTo : from;
  return { from: cappedFrom, to: cappedTo, capped: cappedTo !== to };
};

export const useScoreWindow = () => {
  const { range, handleRange, patch } = useAnalyticsWindow();
  const today = useOrgToday();

  const win = useMemo(() => {
    let from: string;
    let to: string;
    if (range.from && range.to) {
      from = toDateParam(range.from);
      to = toDateParam(range.to);
    } else {
      const fallback = defaultWindow('week', parseDateParam(today) ?? undefined);
      from = toDateParam(new Date(fallback.from));
      to = toDateParam(new Date(fallback.to));
    }
    const capped = capWindowAtToday(from, to, today);
    return { ...capped, requestedTo: to, label: windowLabel(capped.from, capped.to) };
  }, [range, today]);

  return { ...win, today, range, handleRange, patch };
};
