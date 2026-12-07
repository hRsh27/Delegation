import { CalendarDays, CheckCheck, Flag, ShieldAlert, type LucideIcon } from 'lucide-react';
import { orgDayKey } from '../checklist/orgTime';
import { DAY_MS, groupOf, type ChecklistRow, type GroupBy, type QueueGroup } from './verificationModel';

export interface ChecklistSection {
  key: string;
  label: string;
  detail: string | null;
  icon: LucideIcon;
  tone: string;
  rows: ChecklistRow[];
  cleanIds: string[];
  issues: Record<Exclude<QueueGroup, 'ready'>, number>;
}

type SectionHeading = Pick<ChecklistSection, 'label' | 'detail' | 'icon' | 'tone'>;

const WEEKDAY_FMT = new Intl.DateTimeFormat(undefined, { weekday: 'long', timeZone: 'UTC' });
const DAY_FMT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', timeZone: 'UTC' });
const DAY_YEAR_FMT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const NEAR_DAYS: Record<number, string> = { 0: 'Today', 1: 'Yesterday' };

const STATUS_HEADING: Record<QueueGroup, SectionHeading> = {
  critical: { label: 'Critical answers failed', detail: null, icon: ShieldAlert, tone: 'text-danger' },
  attention: { label: 'Needs a look', detail: null, icon: Flag, tone: 'text-warning' },
  ready: { label: 'Ready to approve', detail: null, icon: CheckCheck, tone: 'text-success' },
};

const dayHeading = (dayKey: string, today: string): SectionHeading => {
  const day = new Date(`${dayKey}T00:00:00.000Z`);
  const daysAgo = Math.round((Date.parse(`${today}T00:00:00.000Z`) - day.getTime()) / DAY_MS);
  const sameYear = dayKey.slice(0, 4) === today.slice(0, 4);
  return {
    label: NEAR_DAYS[daysAgo] ?? WEEKDAY_FMT.format(day),
    detail: (sameYear ? DAY_FMT : DAY_YEAR_FMT).format(day),
    icon: CalendarDays,
    tone: 'text-text',
  };
};

const GROUPING: Record<GroupBy, { keyOf: (row: ChecklistRow) => string; heading: (key: string, today: string) => SectionHeading }> = {
  date: { keyOf: (row) => row.dayKey, heading: dayHeading },
  status: { keyOf: groupOf, heading: (key) => STATUS_HEADING[key as QueueGroup] },
};

export const isMultiDay = (instance: { periodStart: string; periodEnd: string }): boolean =>
  Date.parse(instance.periodEnd) - Date.parse(instance.periodStart) > DAY_MS;

export const reviewDayOf = (instance: { periodStart: string; periodEnd: string; submittedAt?: string | null }): string =>
  isMultiDay(instance) && instance.submittedAt ? orgDayKey(Date.parse(instance.submittedAt)) : instance.periodStart.slice(0, 10);

export const buildSections = (rows: readonly ChecklistRow[], groupBy: GroupBy, today: string): ChecklistSection[] => {
  const { keyOf, heading } = GROUPING[groupBy];
  const sections = new Map<string, ChecklistSection>();
  for (const row of rows) {
    const key = keyOf(row);
    const section = sections.get(key) ?? { key, ...heading(key, today), rows: [], cleanIds: [], issues: { critical: 0, attention: 0 } };
    sections.set(key, section);
    section.rows.push(row);
    if (row.risk.clean) section.cleanIds.push(row.id);
    const group = groupOf(row);
    if (group !== 'ready') section.issues[group] += 1;
  }
  return [...sections.values()];
};
