import { describe, expect, it } from 'vitest';
import { handInOf, handInStatus, isMoveBlocked, moveKindOf, quickMoveRemark } from './taskStatusModel';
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

describe('work between teammates', () => {
  const team = { status: 'in_progress', withinTeam: true } as const;

  it('goes straight to done, never to approval', () => {
    expect(handInStatus(team)).toBe('done');
    expect(isMoveBlocked(team, 'done')).toBe(false);
    expect(isMoveBlocked(team, 'pending_approval')).toBe(true);
    expect(isMoveBlocked({ ...team, status: 'todo' }, 'done')).toBe(true);
    expect(moveKindOf('in_progress', 'done')).toBe('finish');
  });

  it('is unlike other work, which waits for approval', () => {
    const other = { status: 'in_progress', withinTeam: false } as const;
    expect(handInStatus(other)).toBe('pending_approval');
    expect(isMoveBlocked(other, 'done')).toBe(true);
    expect(isMoveBlocked(other, 'pending_approval')).toBe(false);
  });
});
