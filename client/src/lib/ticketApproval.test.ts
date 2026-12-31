import { describe, expect, it } from 'vitest';
import { canApproveTicket, taskApprovalSubject } from './ticketApproval';

const pc = { id: 'pc', role: 'PC' as const, departmentId: null };
const task = { userId: 'boss', assigneeId: 'pc', departmentId: 'd1' };

describe('a PC approving their own work', () => {
  it('has the final word on a delegation, whoever raised it and whoever did it', () => {
    expect(canApproveTicket(pc, taskApprovalSubject(task))).toBe(true);
    expect(canApproveTicket(pc, taskApprovalSubject({ ...task, userId: 'pc' }))).toBe(true);
    expect(canApproveTicket(pc, taskApprovalSubject({ ...task, assigneeId: 'x', additionalAssigneeIds: ['pc'] }))).toBe(true);
  });

  it('waits until the department head has approved', () => {
    expect(canApproveTicket(pc, taskApprovalSubject({ ...task, approvalStage: 'HOD' }))).toBe(false);
  });

  it('is not passed on to someone covering for the PC, and does not reach tickets', () => {
    expect(canApproveTicket({ ...pc, isCover: true }, taskApprovalSubject(task))).toBe(false);
    expect(canApproveTicket(pc, task)).toBe(false);
  });
});
