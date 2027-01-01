import { describe, expect, it } from 'vitest';
import type { Event } from '../../api/events';
import { groupComing, groupPast } from './eventDisplay';

const at = (id: string, day: number, hour: number, month = 0): Event => ({
  id, title: id, description: null, type: 'ANNOUNCEMENT', createdAt: '', createdBy: { id: 'a', firstName: 'A', lastName: null },
  eventDate: new Date(2027, month, day, hour).toISOString(),
});
const shape = (groups: ReturnType<typeof groupComing>) => groups.map((g) => [g.title, g.events.map((e) => e.id)]);

describe('event groups', () => {
  const now = new Date(2027, 0, 1, 12).getTime(); // a Friday
  const events = [at('tue', 5, 17), at('sun', 3, 11), at('today', 1, 16), at('morning', 1, 9), at('mon', 4, 0), at('dec', 28, 9, -1), at('nov', 5, 10, -2)];

  it('splits what is coming into today, this week up to Sunday, and later', () => {
    expect(shape(groupComing(events, now))).toEqual([['Today', ['today']], ['This week', ['sun']], ['Later', ['mon', 'tue']]]);
  });

  it('puts only later events after a Sunday', () => {
    expect(shape(groupComing([at('mon', 4, 9)], new Date(2027, 0, 3, 12).getTime()))).toEqual([['Later', ['mon']]]);
  });

  it('lists past events by month, newest first', () => {
    expect(groupPast(events, now).map((g) => g.events.map((e) => e.id))).toEqual([['morning'], ['dec'], ['nov']]);
  });
});
