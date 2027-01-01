import { describe, expect, it } from 'vitest';
import type { Notification } from '@/api/notifications';
import { clusterLine, clusterTitle, notificationLook, shortWhen, subjectOf } from './notificationDisplay';

const notice = (over: Partial<Notification> = {}): Notification => ({
  id: 'n1', type: 'TASK_OVERDUE', title: 'Delegation is late', message: '"Label every cable" is late', ticketId: null, taskId: 't1', checklistInstanceId: null, isRead: false, createdAt: '2027-01-01T06:00:00.000Z', ...over,
});

describe('shortWhen', () => {
  const now = new Date(2027, 0, 8, 15, 0).getTime();
  const at = (...parts: [number, number, number, number, number]) => new Date(...parts).toISOString();

  it('counts minutes and hours today, then names the day', () => {
    expect(shortWhen(new Date(now - 20_000).toISOString(), now)).toBe('Now');
    expect(shortWhen(at(2027, 0, 8, 14, 54), now)).toBe('6 min');
    expect(shortWhen(at(2027, 0, 8, 13, 0), now)).toBe('2 h');
    expect(shortWhen(at(2027, 0, 7, 23, 0), now)).toBe('Thu');
    expect(shortWhen(at(2027, 0, 1, 9, 0), now)).toBe('1 Jan');
  });
});

describe('clusterTitle', () => {
  const three = (over: Partial<Notification> = {}) => ['a', 'b', 'c'].map((id) => notice({ id, taskId: id, ...over }));

  it('says what several notices of one kind are about', () => {
    expect(clusterTitle(three())).toBe('3 delegations are late');
    expect(clusterTitle(three({ type: 'TASK_ASSIGNED' }))).toBe('3 delegations given to you');
  });

  it('gives no count when the same record comes back, or a notice names no record', () => {
    expect(clusterTitle(three({ taskId: 'same' }))).toBeNull();
    expect(clusterTitle(three({ type: 'CHECKLIST_OVERDUE', taskId: null }))).toBeNull();
  });
});

describe('clusterLine', () => {
  it('names two and counts the rest', () => {
    const list = ['A', 'B', 'C', 'D'].map((name) => notice({ id: name, message: `"${name}" is late` }));
    expect(clusterLine(list)).toBe('A, B and 2 more');
    expect(subjectOf(list[0]!)).toBe('A');
  });
});

describe('notificationLook', () => {
  it('shows the kind on the tile and what happened on its corner', () => {
    expect(notificationLook('TASK_OVERDUE')).toMatchObject({ kindLabel: 'Delegation', badge: { tone: 'bg-alert' } });
    expect(notificationLook('CHECKLIST_APPROVED').badge?.tone).toBe('bg-success-strong');
    expect(notificationLook('SOMETHING_NEW')).toMatchObject({ kindLabel: 'Update', badge: undefined });
  });
});
