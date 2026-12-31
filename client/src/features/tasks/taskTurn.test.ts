import { describe, expect, it } from 'vitest';
import type { Task } from '../../api/task';
import { groupByTurn, turnOf } from './taskTurn';

const worker = { id: 'w', role: 'USER' as const, departmentId: 'd' };
const head = { id: 'h', role: 'MANAGER' as const, departmentId: 'd' };
const task = (over: Partial<Task> = {}) =>
  ({ id: 't', userId: 'x', assigneeId: 'w', additionalAssigneeIds: [], departmentId: 'd', status: 'todo', ...over }) as Task;

describe('whose turn it is', () => {
  it('gives the person doing the work their next step', () => {
    expect(turnOf(task(), worker, [worker])).toBe('start');
    expect(turnOf(task({ status: 'in_progress' }), worker, [worker])).toBe('finish');
    expect(turnOf(task({ status: 'on_hold' }), worker, [worker])).toBe('resume');
  });

  it('waits for somebody else once it is handed in, not approved yet, or declined', () => {
    expect(turnOf(task({ status: 'pending_approval', approvalStage: 'HOD' }), worker, [worker])).toBeNull();
    expect(turnOf(task({ awaitingHeadApproval: true }), worker, [worker])).toBeNull();
    expect(turnOf(task({ declinedAt: '2026-01-01' }), worker, [worker])).toBeNull();
  });

  it('asks the head to review a request and finished work, but not to do the work', () => {
    expect(turnOf(task({ awaitingHeadApproval: true }), head, [head])).toBe('review');
    expect(turnOf(task({ status: 'pending_approval', approvalStage: 'HOD' }), head, [head])).toBe('review');
    expect(turnOf(task({ status: 'in_progress' }), head, [head])).toBeNull();
  });

  it('groups without changing the order', () => {
    const list = [task({ id: '1', assigneeId: 'z' }), task({ id: '2' }), task({ id: '3', status: 'done' }), task({ id: '4', status: 'in_progress' })];
    const groups = groupByTurn(list, worker, [worker]);
    expect(groups.mine.map((m) => m.task.id)).toEqual(['2', '4']);
    expect(groups.others.map((t) => t.id)).toEqual(['1']);
    expect(groups.done.map((t) => t.id)).toEqual(['3']);
  });
});
