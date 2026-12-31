import { describe, expect, it } from 'vitest';
import type { Task } from '../../api/task';
import { taskNewsOf } from './taskNews';
import { canReopenAsRaiser } from './taskPermissions';

const NOW = new Date('2026-12-31T10:00:00.000Z').getTime();
const task = (over: Partial<Task> = {}) => ({ id: 't', userId: 'raiser', assigneeId: 'worker', status: 'todo', createdAt: '2026-12-31T04:00:00.000Z', ...over }) as Task;

describe('the chip on a delegation card', () => {
  it('says new only on the day it was made, by the clock of the organisation', () => {
    expect(taskNewsOf(task(), NOW)).toBe('new');
    // 23:50 on the 30th in India, then ten past midnight on the 31st.
    expect(taskNewsOf(task({ createdAt: '2026-12-30T18:20:00.000Z' }), NOW)).toBeNull();
    expect(taskNewsOf(task({ createdAt: '2026-12-30T18:40:00.000Z' }), NOW)).toBe('new');
  });

  it('puts revised before new, until the work is approved', () => {
    expect(taskNewsOf(task({ status: 'in_progress', raiserComplaint: 'Wrong size' }), NOW)).toBe('revised');
    expect(taskNewsOf(task({ status: 'pending_approval', raiserComplaint: 'Wrong size' }), NOW)).toBe('revised');
    expect(taskNewsOf(task({ status: 'done', raiserComplaint: 'Wrong size' }), NOW)).toBeNull();
  });
});

describe('reopening as the raiser', () => {
  it('is for the raiser only, once the work was marked completed', () => {
    const raiser = { id: 'raiser', role: 'USER' as const };
    expect(canReopenAsRaiser(task({ status: 'pending_approval' }), raiser)).toBe(true);
    expect(canReopenAsRaiser(task({ status: 'done' }), raiser)).toBe(true);
    expect(canReopenAsRaiser(task({ status: 'in_progress' }), raiser)).toBe(false);
    expect(canReopenAsRaiser(task({ status: 'done', declinedAt: '2026-12-31T05:00:00.000Z' }), raiser)).toBe(false);
    expect(canReopenAsRaiser(task({ status: 'done' }), { id: 'worker', role: 'USER' })).toBe(false);
    expect(canReopenAsRaiser(task({ status: 'done', additionalAssigneeIds: ['raiser'] }), raiser)).toBe(false);
  });
});
