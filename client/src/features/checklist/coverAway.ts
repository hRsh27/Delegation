import type { CoverAway } from '../../api/approvalCover';
import { halfText, isHalfDay } from '../../lib/dayPart';

const pad = (n: number) => String(n).padStart(2, '0');
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const DAY = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const dayText = (key: string) => DAY.format(new Date(`${key}T00:00:00Z`));
const spanText = (away: CoverAway) => (away.from === away.to ? [dayText(away.from), isHalfDay(away.dayPart) && `(${halfText(away.dayPart)})`].filter(Boolean).join(' ') : `${dayText(away.from)} to ${dayText(away.to)}`);

const PHRASE: Record<CoverAway['kind'], string> = {
  LEAVE: 'is on leave',
  LEAVE_PENDING: 'has asked for leave',
  COVERED: 'has passed their own approvals to someone',
};

/** The away spells that overlap the picked cover dates, or every upcoming one while no dates are picked. */
export const clashingAway = (away: readonly CoverAway[], from: Date | null, to: Date | null, today: Date = new Date()): CoverAway[] => {
  if (!to) return [...away];
  const lo = dayKey(from ?? today);
  const hi = dayKey(to);
  return away.filter((a) => a.from <= hi && a.to >= lo);
};

/** One sentence telling who is away and when, or null when nothing clashes. */
export const awayWarning = (name: string, clashes: readonly CoverAway[], datesPicked: boolean): string | null => {
  if (clashes.length === 0) return null;
  const spells = [...clashes].sort((a, b) => a.from.localeCompare(b.from)).map((a) => `${PHRASE[a.kind]} ${spanText(a)}`);
  const after = datesPicked
    ? 'Covers do not pass on, so your approvals would wait. Pick someone else, or check with them first.'
    : 'Check that your leave dates do not clash.';
  return `${name} ${spells.join(', and ')}. ${after}`;
};
