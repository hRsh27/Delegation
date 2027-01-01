import { describe, expect, it } from 'vitest';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { canCompleteAllRun, canWaiveRun } from './canWaive';

const run: Pick<ChecklistInstance, 'assigneeIds' | 'reviewerIds' | 'verificationStatus' | 'coordinatorRun'> = {
  assigneeIds: ['filler'], reviewerIds: ['picked-head'], verificationStatus: 'PENDING_APPROVAL', coordinatorRun: false,
};
const head = (id: string) => ({ id, role: 'MANAGER' });

describe('department head buttons on a team checklist', () => {
  it('lets the picked head waive and complete all', () => {
    expect(canWaiveRun(head('picked-head'), run)).toBe(true);
    expect(canCompleteAllRun(head('picked-head'), run, true)).toBe(true);
  });

  it('hides them from a head who only views the team run', () => {
    expect(canWaiveRun(head('other-head'), run)).toBe(false);
    expect(canWaiveRun({ id: 'other-head', role: 'SENIOR' }, run)).toBe(false);
    expect(canCompleteAllRun(head('other-head'), run, true)).toBe(false);
  });

  it('lets a PC review what another PC filled in, but not fill it in for them', () => {
    const filledByPc = { ...run, coordinatorRun: true };
    expect(canWaiveRun({ id: 'p', role: 'PC' }, filledByPc)).toBe(true);
    expect(canCompleteAllRun({ id: 'p', role: 'PC' }, filledByPc, false)).toBe(false);
  });

  it('keeps Admin and PC as they were', () => {
    expect(canWaiveRun({ id: 'a', role: 'ADMIN' }, run)).toBe(true);
    expect(canCompleteAllRun({ id: 'p', role: 'PC' }, run, false)).toBe(true);
  });
});
