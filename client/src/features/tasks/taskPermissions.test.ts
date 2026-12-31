import { describe, expect, it } from 'vitest';
import { canAssignTask, canEditTaskContent, canMoveTask, viewOnlyReason } from './taskPermissions';
import type { Task } from '../../api/task';

const pc = { id: 'pc', role: 'PC' as const };
const task = (over: Partial<Task>) => ({ id: 't', userId: 'admin', assigneeId: 'pc', status: 'todo', ...over }) as Task;

describe('what a PC can do on a delegation', () => {
  it('lets them edit and move one that is given to them, but not choose who does it', () => {
    for (const mine of [task({}), task({ assigneeId: 'x', additionalAssigneeIds: ['pc'] })]) {
      expect(canEditTaskContent(mine, pc)).toBe(true);
      expect(canMoveTask(mine, pc)).toBe(true);
      expect(canAssignTask(mine, pc)).toBe(false);
      expect(viewOnlyReason(mine, pc)).toBeNull();
    }
  });

  it('leaves the rest for them to approve only', () => {
    const other = task({ assigneeId: 'x' });
    expect(canEditTaskContent(other, pc)).toBe(false);
    expect(canMoveTask(other, pc)).toBe(false);
    expect(viewOnlyReason(other, pc)).toContain('You approve this delegation');
  });

  it('closes it once it is approved, and keeps a draft shut until it is sent', () => {
    expect(canEditTaskContent(task({ status: 'done' }), pc)).toBe(false);
    expect(viewOnlyReason(task({ status: 'done' }), pc)).toContain('approved and closed');
    expect(canEditTaskContent(task({ status: 'draft' }), pc)).toBe(false);
  });
});
