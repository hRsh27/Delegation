import { describe, expect, it } from 'vitest';
import { comingUp } from './comingItems';

const today = '2027-01-10';
const now = new Date(2027, 0, 10, 12).getTime();
const leave = { mine: false, userName: 'Asha Sharma', status: 'APPROVED' as const, dayPart: 'FULL' as const };

describe('comingUp', () => {
  it('puts everything of the next two weeks in order of day', () => {
    const items = comingUp({
      today,
      now,
      leave: [{ ...leave, id: 'l', startDate: '2027-01-14', endDate: '2027-01-15' }],
      holidays: [{ id: 'h', name: 'Founders day', date: '2027-01-12' }],
      events: [{ id: 'e', title: 'Stock count', type: 'DEADLINE', eventDate: new Date(2027, 0, 11, 9).toISOString() }],
    });
    expect(items.map((i) => i.id)).toEqual(['event-e', 'holiday-h', 'leave-l']);
  });

  it('shows someone already away under today', () => {
    const [item] = comingUp({ today, now, leave: [{ ...leave, id: 'l', startDate: '2027-01-08', endDate: '2027-01-10' }] });
    expect(item).toMatchObject({ date: today, title: 'Asha Sharma', line: 'Away today' });
  });

  it('leaves out what is over, too far off or not approved', () => {
    expect(comingUp({
      today,
      now,
      leave: [
        { ...leave, id: 'over', startDate: '2027-01-01', endDate: '2027-01-09' },
        { ...leave, id: 'asked', status: 'PENDING', startDate: '2027-01-11', endDate: '2027-01-11' },
      ],
      holidays: [{ id: 'far', name: 'Republic day', date: '2027-01-26' }],
      events: [{ id: 'past', title: 'Meeting', type: 'ANNOUNCEMENT', eventDate: new Date(2027, 0, 10, 9).toISOString() }],
    })).toEqual([]);
  });
});
