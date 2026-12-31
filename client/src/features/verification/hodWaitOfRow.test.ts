import { describe, expect, it } from 'vitest';
import type { ChecklistInstance } from '../../api/checklistInstances';
import { DAY_MS, hodWaitOfRow } from './verificationModel';

const row = (run: Partial<ChecklistInstance>) => ({ waitingSince: 0, instance: { verificationStatus: 'PENDING_APPROVAL', approvalStage: 'HOD', ...run } as ChecklistInstance });

describe('hodWaitOfRow', () => {
  it('counts only runs still waiting on the HOD', () => {
    expect(hodWaitOfRow(row({}), 9 * DAY_MS)).toEqual({ days: 9, veryLate: false });
    expect(hodWaitOfRow(row({ approvalStage: 'PC' }), 9 * DAY_MS)).toBeNull();
    expect(hodWaitOfRow(row({ verificationStatus: 'APPROVED' }), 9 * DAY_MS)).toBeNull();
  });
});
