import type { Event } from '../../../api/events';
import type { LeaveEntry } from '../../../api/leave';
import { clockText, dayText, keyFromDay, dayFromKey } from '../../../lib/dayText';
import { halfText, isHalfDay, type DayPart } from '../../../lib/dayPart';
import { addDays, leaveRange } from '../../leave/leaveDisplay';
import { EVENT_KIND } from '../../events/eventDisplay';

const DAYS_AHEAD = 14;

export interface ComingItem {
  id: string;
  /** YYYY-MM-DD */
  date: string;
  title: string;
  line: string;
  to: string;
}

interface ComingSources {
  today: string;
  now: number;
  leave?: readonly Pick<LeaveEntry, 'id' | 'mine' | 'userName' | 'status' | 'startDate' | 'endDate' | 'dayPart'>[];
  holidays?: readonly { id: string; name: string; date: string; dayPart?: DayPart }[];
  events?: readonly Pick<Event, 'id' | 'title' | 'type' | 'eventDate'>[];
}

/** Who is away, the holidays and the events of the next two weeks, soonest first. */
export const comingUp = ({ today, now, leave = [], holidays = [], events = [] }: ComingSources): ComingItem[] => {
  const last = addDays(today, DAYS_AHEAD);
  const items: ComingItem[] = [
    ...leave.filter((l) => l.status === 'APPROVED' && l.endDate >= today && l.startDate <= last).map((l) => ({
      id: `leave-${l.id}`,
      date: l.startDate < today ? today : l.startDate,
      title: l.mine ? 'Your leave' : l.userName,
      line: l.startDate > today || isHalfDay(l.dayPart) ? `Away ${leaveRange(l)}` : l.endDate === today ? 'Away today' : `Away until ${dayText(dayFromKey(l.endDate))}`,
      to: `/leave?open=${l.id}`,
    })),
    ...holidays.filter((h) => h.date >= today && h.date <= last).map((h) => ({ id: `holiday-${h.id}`, date: h.date, title: h.name, line: isHalfDay(h.dayPart) ? `Half-day holiday, ${halfText(h.dayPart)}` : 'Holiday', to: `/calendar?day=${h.date}` })),
    ...events.flatMap((e) => {
      const at = new Date(e.eventDate);
      const date = keyFromDay(at);
      return at.getTime() >= now && date <= last ? [{ id: `event-${e.id}`, date, title: e.title, line: `${EVENT_KIND[e.type].label}, ${clockText(at)}`, to: `/events?open=${e.id}` }] : [];
    }),
  ];
  return items.sort((a, b) => a.date.localeCompare(b.date));
};
