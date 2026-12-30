import { describe, expect, it } from 'vitest';
import { handInOf, moveKindOf, quickMoveRemark } from './taskStatusModel';
import type { TaskStatusUpdate } from '../../api/task';

describe('quickMoveRemark', () => {
  it('has a remark ready when starting or resuming is left blank', () => {
    expect(quickMoveRemark('todo', 'in_progress')).toBe('Started work.');
    expect(quickMoveRemark('on_hold', 'in_progress')).toBe('Resumed work.');
  });

  it('needs a written remark on every other move', () => {
    expect(quickMoveRemark('in_progress', 'pending_approval')).toBeUndefined();
    expect(quickMoveRemark('in_progress', 'on_hold')).toBeUndefined();
    expect(quickMoveRemark('in_progress', 'todo')).toBeUndefined();
    expect(quickMoveRemark('done', 'in_progress')).toBeUndefined();
  });
});

describe('moveKindOf', () => {
  it('names each move that needs a reason', () => {
    expect(moveKindOf('in_progress', 'pending_approval')).toBe('review');
    expect(moveKindOf('todo', 'on_hold')).toBe('hold');
    expect(moveKindOf('done', 'in_progress')).toBe('reopen');
    expect(moveKindOf('in_progress', 'todo')).toBe('back');
    expect(moveKindOf('todo', 'in_progress')).toBe('quick');
  });
});

describe('handInOf', () => {
  const update = (fromStatus: string, toStatus: string, remark: string) => ({ fromStatus, toStatus, remark }) as TaskStatusUpdate;

  it("keeps the team's own note after the head approves on top of it", () => {
    const statusUpdates = [
      update('pending_approval', 'pending_approval', 'Approved by the department head, sent to PC.'),
      update('in_progress', 'pending_approval', 'Cash matched'),
      update('todo', 'in_progress', 'Started'),
    ];
    expect(handInOf({ statusUpdates })?.remark).toBe('Cash matched');
  });

  it('is empty until the work is handed in', () => {
    expect(handInOf({ statusUpdates: [update('todo', 'in_progress', 'Started')] })).toBeNull();
    expect(handInOf({})).toBeNull();
  });
});
