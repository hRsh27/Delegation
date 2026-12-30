import type { NavBadge, NavBadgeMap } from './useNavBadges';

export type ReminderTone = 'overdue' | 'open';

export interface ReminderTotals {
  overdue: number;
  due: number;
}

export interface Dismissal extends ReminderTotals {
  day: string;
}

export interface ReminderRow {
  to: keyof NavBadgeMap;
  label: string;
  badge: NavBadge;
}

const MODULE_LABEL: Record<keyof NavBadgeMap, string> = {
  '/tickets': 'Tickets',
  '/tasks': 'Delegations',
  '/todo': 'To-Do',
  '/checklists': 'Checklists',
};

const TONE_RULES: [ReminderTone, (t: ReminderTotals) => boolean][] = [
  ['overdue', (t) => t.overdue > 0],
  ['open', (t) => t.due > 0],
];

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const reminderTotals = (badges: NavBadgeMap): ReminderTotals =>
  Object.values(badges).reduce((sum, b) => ({ overdue: sum.overdue + b.overdue, due: sum.due + b.due }), { overdue: 0, due: 0 });

export const reminderTone = (totals: ReminderTotals): ReminderTone | null => TONE_RULES.find(([, applies]) => applies(totals))?.[0] ?? null;

export const reminderLabel = (totals: ReminderTotals) =>
  [totals.overdue > 0 && `${totals.overdue} overdue`, totals.due > 0 && (totals.overdue > 0 ? `${totals.due} open` : plural(totals.due, 'open item', 'open items'))].filter(Boolean).join(' · ');

export const reminderRows = (badges: NavBadgeMap): ReminderRow[] =>
  (Object.keys(MODULE_LABEL) as (keyof NavBadgeMap)[])
    .map((to) => ({ to, label: MODULE_LABEL[to], badge: badges[to] }))
    .filter((row) => row.badge.overdue + row.badge.due > 0)
    .sort((a, b) => b.badge.overdue - a.badge.overdue || b.badge.due - a.badge.due);

export const isDismissed = (dismissal: Dismissal | null, day: string, totals: ReminderTotals) =>
  !!dismissal && dismissal.day === day && totals.overdue <= dismissal.overdue && totals.due <= dismissal.due;

export const parseDismissal = (raw: string | null): Dismissal | null => {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Dismissal>;
    return typeof value.day === 'string' && typeof value.overdue === 'number' && typeof value.due === 'number'
      ? { day: value.day, overdue: value.overdue, due: value.due }
      : null;
  } catch {
    return null;
  }
};
