import { describe, expect, it } from 'vitest';
import { canAssignTask, canEditTaskContent, canMoveTask, viewOnlyReason } from './taskPermissions';
import type { Task } from '../../api/task';

const pc = { id: 'pc', role: 'PC' as const };
const task = (over: Partial<Task>) => ({ id: 't', userId: 'admin', assigneeId: 'pc', status: 'todo', ...over }) as Task;

describe('what a PC can do on a delegation', () => {
  it('is what an admin can do, on anyone\'s and at any stage', () => {
    for (const status of ['draft', 'todo', 'done'] as const) {
      const other = task({ assigneeId: 'x', status });
      expect(canEditTaskContent(other, pc)).toBe(true);
      expect(canMoveTask(other, pc)).toBe(true);
      expect(canAssignTask(other, pc)).toBe(true);
      expect(viewOnlyReason(other, pc)).toBeNull();
    }
    expect(canMoveTask(task({ awaitingHeadApproval: true }), pc)).toBe(true);
  });
});

describe('what the staff doing it can do once it is closed', () => {
  it('is only read it', () => {
    const worker = { id: 'x', role: 'USER' as const };
    expect(canMoveTask(task({ assigneeId: 'x', status: 'done' }), worker)).toBe(false);
    expect(viewOnlyReason(task({ assigneeId: 'x', status: 'done' }), worker)).toContain('closed');
  });
});
