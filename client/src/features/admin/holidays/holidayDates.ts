const DAY_MS = 86_400_000;


export const asUtc = (date: string) => new Date(`${date}T00:00:00Z`);
const utcKey = (d: Date) => d.toISOString().slice(0, 10);
const dayNumber = (date: string) => asUtc(date).getTime() / DAY_MS;
export const daysUntil = (date: string, today: string) => Math.round(dayNumber(date) - dayNumber(today));

const WHEN_BY_DIFF: Record<number, string> = { 0: 'today', 1: 'tomorrow' };

/** "today", "tomorrow" or "in 13 days". */
export const countdownText = (diff: number) => WHEN_BY_DIFF[diff] ?? `in ${diff} days`;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const MAX_RANGE_DAYS = 60;

export const datesBetween = (from: string, to: string): string[] => {
  const out: string[] = [];
  for (let d = dayNumber(from); d <= dayNumber(to) && out.length < MAX_RANGE_DAYS; d++) out.push(utcKey(new Date(d * DAY_MS)));
  return out;
};

/** What saving would take away, or null when nothing goes. */
export const holidayClearsText = ({ untouchedRuns, startedRuns }: { untouchedRuns: number; startedRuns: number }): string | null => {
  if (!untouchedRuns) return null;
  const kept = startedRuns > 0 ? ` ${startedRuns} already started ${startedRuns === 1 ? 'is' : 'are'} kept.` : '';
  return `This clears ${plural(untouchedRuns, 'checklist', 'checklists')} nobody started.${kept}`;
};

/** The next Sunday, today included, or every Sunday left this month. */
export const sundaysFrom = (today: string, untilMonthEnd: boolean): string[] => {
  const start = asUtc(today);
  const first = new Date(start);
  first.setUTCDate(start.getUTCDate() + ((7 - start.getUTCDay()) % 7));
  if (!untilMonthEnd) return [utcKey(first)];
  const out: string[] = [];
  for (const d = new Date(first); d.getUTCMonth() === start.getUTCMonth(); d.setUTCDate(d.getUTCDate() + 7)) out.push(utcKey(d));
  return out;
};
