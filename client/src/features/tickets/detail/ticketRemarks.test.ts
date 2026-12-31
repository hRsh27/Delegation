import { describe, expect, it } from 'vitest';
import type { Ticket } from '../../../api/ticket';
import { ticketRemarks } from './ticketRemarks';

const at = (hour: number) => `2026-12-31T0${hour}:00:00.000Z`;
const person = { id: 'u1', email: '', firstName: 'Asha', role: 'USER' };
const update = (id: string, fromStatus: string, hour: number) =>
  ({ id, fromStatus, toStatus: 'IN_PROGRESS', remark: id, changedByUser: person, photos: [], createdAt: at(hour) });

describe('ticketRemarks', () => {
  it('puts work updates and remarks in one list, newest first, without the status moves', () => {
    const ticket = {
      status: 'IN_PROGRESS',
      statusUpdates: [update('half done', 'IN_PROGRESS', 3), update('started', 'OPEN', 1)],
      comments: [
        { id: 'c1', body: 'When will it be ready?', author: { ...person, firstName: 'Ravi' }, createdAt: at(2) },
        { id: 'c2', body: 'Thanks', author: null, createdAt: at(4) },
      ],
    } as unknown as Ticket;
    expect(ticketRemarks(ticket).map(({ name, text }) => [name, text])).toEqual([
      ['Someone', 'Thanks'], ['Asha', 'half done'], ['Ravi', 'When will it be ready?'],
    ]);
  });
});
