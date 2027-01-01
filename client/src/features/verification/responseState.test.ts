import { describe, expect, it } from 'vitest';
import { isUndecided, responseStateOf } from './responseState';

const waiting = (approvalStage: 'HOD' | 'PC'): Parameters<typeof responseStateOf>[0] => ({ verificationStatus: 'PENDING_APPROVAL', approvalStage, scoringMode: 'RULE', verifiedAt: null, isMissed: false });

describe('responseStateOf a run this viewer does not decide', () => {
  it('says who it waits for', () => {
    expect(responseStateOf(waiting('HOD'), 'PC')).toBe('with_head');
    expect(responseStateOf(waiting('PC'), 'MANAGER')).toBe('with_pc');
  });

  it('never tells a PC that it waits with the PC', () => {
    expect(responseStateOf(waiting('PC'), 'PC')).toBe('with_admin');
  });

  it('counts all of those as undecided, and nothing else', () => {
    expect((['with_head', 'with_pc', 'with_admin'] as const).every(isUndecided)).toBe(true);
    expect((['approved', 'submitted', 'sent_back', 'missed'] as const).some(isUndecided)).toBe(false);
  });
});
