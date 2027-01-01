import { CalendarClock, ClipboardCheck, ClipboardList, ListTodo, TicketCheck } from 'lucide-react';
import type { PhoneStatus } from '../tasks/phone/phoneTaskDisplay';

export type CalendarKind = 'ticket' | 'delegation' | 'checklist' | 'todo' | 'event';

export interface CalendarItem {
  id: string;
  title: string;
  kind: CalendarKind;
  date: Date;
  completed: boolean;
  /** How long it is past its time, such as "1 day late". */
  late?: string;
  link: string;
  /** The time of day. Left out for work that is due some time that day. */
  time?: string;
  /** What kind it is in words, and who has it. */
  facts: string[];
}

/** `label` names the kind as a group, in the order the filter shows them. */
export const CALENDAR_KIND: Record<CalendarKind, PhoneStatus> = {
  ticket: { label: 'Tickets', icon: TicketCheck, tone: 'bg-solid-ticket' },
  delegation: { label: 'Delegations', icon: ClipboardList, tone: 'bg-solid-delegation' },
  checklist: { label: 'Checklists', icon: ClipboardCheck, tone: 'bg-solid-checklist' },
  todo: { label: 'To-do', icon: ListTodo, tone: 'bg-solid-todo' },
  event: { label: 'Events', icon: CalendarClock, tone: 'bg-solid-muted' },
};

export const CALENDAR_KINDS = Object.keys(CALENDAR_KIND) as CalendarKind[];

export const buildMonthGrid = (year: number, month: number): Date[] => {
  const lead = new Date(year, month, 1).getDay();
  return Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - lead + i));
};

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type CalendarCreateKind = 'ticket' | 'delegation' | 'todo';

export const CALENDAR_CREATE_OPTIONS: { kind: CalendarCreateKind; title: string; hint: string }[] = [
  { kind: 'ticket', title: 'Ticket', hint: 'Report a problem' },
  { kind: 'delegation', title: 'Delegation', hint: 'Give work to someone' },
  { kind: 'todo', title: 'To-do', hint: 'A note for yourself' },
];

/** Six in the evening of that day, or an hour from now once that has passed. Nothing for a day that is over. */
export const defaultDueFor = (day: Date, nowMs: number): Date | undefined => {
  const evening = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 18);
  if (evening.getTime() > nowMs) return evening;
  const soon = new Date(nowMs + 60 * 60 * 1000);
  return soon.toDateString() === day.toDateString() ? soon : undefined;
};

/** "Showing all", "Showing events only" or "Showing 3 of 5 kinds". */
export const showingText = (hidden: ReadonlySet<CalendarKind>): string => {
  const shown = CALENDAR_KINDS.filter((k) => !hidden.has(k));
  if (!hidden.size) return 'Showing all';
  if (shown.length === 1) return `Showing ${CALENDAR_KIND[shown[0]].label.toLowerCase()} only`;
  return shown.length ? `Showing ${shown.length} of ${CALENDAR_KINDS.length} kinds` : 'Nothing is showing';
};
