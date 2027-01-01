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
