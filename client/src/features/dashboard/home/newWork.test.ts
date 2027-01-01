import { describe, expect, it } from 'vitest';
import type { Notification } from '../../../api/notifications';
import { newWorkSince } from './newWork';

const notice = (over: Partial<Notification>): Notification => ({
  id: 'n', type: 'TICKET_ASSIGNED', title: 'New ticket', message: '"Fix the AC" was given to you.', ticketId: 't1', taskId: null, checklistInstanceId: null, isRead: false, createdAt: '2027-01-01T05:00:00Z', ...over,
});
const SINCE = Date.parse('2026-12-31T12:00:00Z');

describe('newWorkSince', () => {
  it('names the work and where it opens', () => {
    expect(newWorkSince([notice({})], SINCE)).toEqual([{ id: 'n', kind: 'ticket', title: 'Fix the AC', detail: 'Given to you', to: '/tickets?open=t1' }]);
  });

  it('leaves out what was read, seen before, or is not new work', () => {
    expect(newWorkSince([notice({ isRead: true }), notice({ createdAt: '2026-12-30T05:00:00Z' }), notice({ type: 'TICKET_COMMENT' })], SINCE)).toEqual([]);
  });

  it('shows each piece of work once, by its newest notice', () => {
    const items = newWorkSince([notice({ id: 'old' }), notice({ id: 'new', createdAt: '2027-01-01T06:00:00Z' })], SINCE);
    expect(items.map((i) => i.id)).toEqual(['new']);
  });
});
