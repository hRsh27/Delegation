import { describe, expect, it } from 'vitest';
import { canApproveTicket, isFinalApproval, taskApprovalSubject } from './ticketApproval';

const pc = { id: 'pc', role: 'PC' as const, departmentId: null };
const task = { userId: 'boss', assigneeId: 'pc', departmentId: 'd1' };

describe('a PC approving their own work', () => {
  it('has the final word on a delegation, whoever raised it and whoever did it', () => {
    expect(canApproveTicket(pc, taskApprovalSubject(task))).toBe(true);
    expect(canApproveTicket(pc, taskApprovalSubject({ ...task, userId: 'pc' }))).toBe(true);
    expect(canApproveTicket(pc, taskApprovalSubject({ ...task, assigneeId: 'x', additionalAssigneeIds: ['pc'] }))).toBe(true);
  });

  it('does not wait for the department head, like an admin', () => {
    const atHead = taskApprovalSubject({ ...task, approvalStage: 'HOD' });
    expect(canApproveTicket(pc, atHead)).toBe(true);
    expect(isFinalApproval(pc, atHead)).toBe(true);
  });

  it('reaches tickets too, but is not passed on to someone covering for the PC', () => {
    expect(canApproveTicket(pc, task)).toBe(true);
    expect(canApproveTicket({ ...pc, isCover: true }, task)).toBe(false);
    expect(canApproveTicket({ ...pc, isCover: true }, { ...task, assigneeId: 'x' })).toBe(true);
  });
});

describe('a department head approving finished work', () => {
  const head = { id: 'h1', role: 'MANAGER' as const, departmentId: 'd1' };
  const atHead = { ...task, assigneeId: 'x', approvalStage: 'HOD' as const };

  it('closes it, unless they did the work', () => {
    expect(canApproveTicket(head, atHead)).toBe(true);
    expect(isFinalApproval(head, atHead)).toBe(true);
    expect(canApproveTicket(head, { ...atHead, assigneeId: 'h1' })).toBe(false);
    expect(canApproveTicket(head, { ...atHead, approvalStage: 'PC' as const })).toBe(false);
  });

  it('answers only for their own department when others are on it too', () => {
    const shared = taskApprovalSubject({ ...atHead, departmentApprovals: [{ departmentId: 'd1', completion: 'pending' }, { departmentId: 'd2', completion: 'pending' }] });
    expect(canApproveTicket(head, shared)).toBe(true);
    expect(isFinalApproval(head, shared)).toBe(false);
  });
});
