import { AlarmClock, Megaphone, Radio } from 'lucide-react';
import type { Event, EventType } from '../../api/events';
import { monthYearText } from '../../lib/dayText';
import type { PhoneStatus } from '../tasks/phone/phoneTaskDisplay';

export const EVENT_KIND: Record<EventType, PhoneStatus> = {
  DEADLINE: { label: 'Deadline', icon: AlarmClock, tone: 'bg-alert' },
  ANNOUNCEMENT: { label: 'Notice', icon: Megaphone, tone: 'bg-primary-600' },
  BROADCAST: { label: 'Broadcast', icon: Radio, tone: 'bg-solid-todo' },
};

export type EventTypeFilter = EventType | 'ALL';

export const EVENT_TYPE_PILLS: { key: EventTypeFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'DEADLINE', label: 'Deadlines' },
  { key: 'ANNOUNCEMENT', label: 'Notices' },
  { key: 'BROADCAST', label: 'Broadcasts' },
];

export const EVENT_TABS = [
  { value: 'coming', label: 'Coming up' },
  { value: 'past', label: 'Past' },
] as const;

export type EventTab = (typeof EVENT_TABS)[number]['value'];

export interface EventGroup {
  title: string;
  events: Event[];
}

const startOfDay = (ms: number, addDays = 0): number => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + addDays).getTime();
};

const groupBy = (events: Event[], titleOf: (at: number) => string): EventGroup[] => {
  const groups = new Map<string, Event[]>();
  for (const event of events) {
    const title = titleOf(Date.parse(event.eventDate));
    groups.set(title, [...(groups.get(title) ?? []), event]);
  }
  return [...groups].map(([title, list]) => ({ title, events: list }));
};

/** What is still to come, soonest first. A week ends on Sunday. */
export const groupComing = (events: readonly Event[], now: number): EventGroup[] => {
  const tomorrow = startOfDay(now, 1);
  const weekEnd = startOfDay(now, 8 - (new Date(now).getDay() || 7));
  const sorted = events.filter((e) => Date.parse(e.eventDate) >= now).sort((a, b) => Date.parse(a.eventDate) - Date.parse(b.eventDate));
  return groupBy(sorted, (at) => (at < tomorrow ? 'Today' : at < weekEnd ? 'This week' : 'Later'));
};

/** What is over, newest first, by month. */
export const groupPast = (events: readonly Event[], now: number): EventGroup[] => {
  const sorted = events.filter((e) => Date.parse(e.eventDate) < now).sort((a, b) => Date.parse(b.eventDate) - Date.parse(a.eventDate));
  return groupBy(sorted, (at) => monthYearText(new Date(at)));
};
