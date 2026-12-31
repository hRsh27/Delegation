import { Check, Clock3, Minus, X, type LucideIcon } from 'lucide-react';
import type { FillRing, FillRingsPerson, RingCadence } from '../../../api/exceptions';
import { windowFor, type ScorePeriod } from '../../dashboard/scorePeriods';
import { dayMonthOf } from '../attentionDisplay';

export const RING_CADENCES: readonly RingCadence[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY'];
export const CADENCE_LABEL: Record<RingCadence, string> = { DAILY: 'Daily', WEEKLY: 'Weekly', MONTHLY: 'Monthly', QUARTERLY: 'Quarterly' };

export type RingTab = 'ALL' | RingCadence;
export const RING_TABS: readonly RingTab[] = ['ALL', ...RING_CADENCES];

/** The rings a tab shows. */
export const cadencesOf = (tab: RingTab): readonly RingCadence[] => (tab === 'ALL' ? RING_CADENCES : [tab]);

/** How far the arrows step in each tab. Every ring at once moves a day at a time. */
const STEP: Record<RingTab, ScorePeriod> = { ALL: 'day', DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', QUARTERLY: 'quarter' };

export type RingStatus = 'missed' | 'pending' | 'filled' | 'none';
export type RingFilter = 'all' | Exclude<RingStatus, 'none'>;

export const STATUS_LOOK: Record<RingStatus, { label: string; icon: LucideIcon; stroke: string; text: string; tone: string }> = {
  filled: { label: 'Filled', icon: Check, stroke: 'stroke-vivid-green', text: 'text-vivid-green-text', tone: 'bg-success-strong' },
  pending: { label: 'Pending', icon: Clock3, stroke: 'stroke-vivid-pending', text: 'text-vivid-pending', tone: 'bg-priority-medium' },
  missed: { label: 'Missed', icon: X, stroke: 'stroke-vivid-red', text: 'text-vivid-red-text', tone: 'bg-alert' },
  none: { label: 'Nothing due', icon: Minus, stroke: 'stroke-border', text: 'text-text-light', tone: 'bg-solid-muted' },
};
export const ARC_ORDER = ['filled', 'pending', 'missed'] as const;

export type RingCounts = Pick<FillRing, 'filled' | 'missed' | 'pending'>;

export const dueOf = (ring: RingCounts) => ring.filled + ring.missed + ring.pending;

/** One word for a ring: a missed checklist outweighs one still open, and it is filled only when all of it is. */
export const statusOf = (ring: RingCounts): RingStatus =>
  ring.missed > 0 ? 'missed' : ring.pending > 0 ? 'pending' : ring.filled > 0 ? 'filled' : 'none';

const RANK: Record<RingStatus, number> = { missed: 0, pending: 1, filled: 2, none: 3 };

/** The person's worst ring in the tab. */
export const personStatus = (person: FillRingsPerson, tab: RingTab): RingStatus =>
  cadencesOf(tab).map((c) => statusOf(person.rings[c])).reduce((worst, s) => (RANK[s] < RANK[worst] ? s : worst));

export interface RingRow { person: FillRingsPerson; status: RingStatus }

/** The people with something due in the tab, the ones who missed most first. */
export const ringRows = (people: readonly FillRingsPerson[], tab: RingTab, query: string): RingRow[] => {
  const q = query.trim().toLowerCase();
  const missed = (p: FillRingsPerson) => cadencesOf(tab).reduce((n, c) => n + p.rings[c].missed, 0);
  return people
    .filter((p) => !q || p.name.toLowerCase().includes(q) || p.departmentName?.toLowerCase().includes(q))
    .map((person) => ({ person, status: personStatus(person, tab) }))
    .filter((r) => r.status !== 'none')
    .sort((a, b) => RANK[a.status] - RANK[b.status] || missed(b.person) - missed(a.person) || a.person.name.localeCompare(b.person.name));
};

export const countByStatus = (rows: readonly RingRow[]): Record<RingFilter, number> => {
  const counts = { all: rows.length, missed: 0, pending: 0, filled: 0 };
  for (const { status } of rows) if (status !== 'none') counts[status] += 1;
  return counts;
};

export interface Arc { status: (typeof ARC_ORDER)[number]; start: number; length: number }

const GAP = 4;
/** A little past the end, so a ring of one status closes without a seam. */
const CLOSED = 102;

/** The ring as arcs of a circle 100 long, one for each status, with a gap between two of them. */
export const arcsOf = (ring: RingCounts): Arc[] => {
  const due = dueOf(ring);
  const parts = ARC_ORDER.filter((s) => ring[s] > 0).length;
  const gap = parts > 1 ? GAP : 0;
  let start = 0;
  return ARC_ORDER.map((status) => {
    const share = due > 0 ? (ring[status] / due) * 100 : 0;
    const arc = { status, start: start + gap / 2, length: share === 100 ? CLOSED : share > 0 ? Math.max(share - gap, 1) : 0 };
    start += share;
    return arc;
  });
};

export interface RingPeriod { label: string; word: string; isCurrent: boolean }

export const ringPeriod = (tab: RingTab, on: string, today: string): RingPeriod => {
  const word = STEP[tab];
  const { from, to, label } = windowFor(word, 0, on);
  if (from <= today && today <= to) return { label: word === 'day' ? 'Today' : `This ${word}`, word, isCurrent: true };
  const dated = word === 'day' ? dayMonthOf(from) : word === 'week' ? `${dayMonthOf(from)} to ${dayMonthOf(to)}` : label;
  return { label: dated, word, isCurrent: false };
};

/** The day to show one step back or forward: the last day of that period, or '' for today. */
export const stepRingDay = (tab: RingTab, on: string, by: -1 | 1, today: string): string => {
  const { to } = windowFor(STEP[tab], by, on);
  return to >= today ? '' : to;
};
