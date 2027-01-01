import { describe, expect, it } from 'vitest';
import { isUndecided, responseStateOf } from './responseState';

const waiting = (approvalStage: 'HOD' | 'PC'): Parameters<typeof responseStateOf>[0] => ({ verificationStatus: 'PENDING_APPROVAL', approvalStage, scoringMode: 'RULE', verifiedAt: null, isMissed: false });

describe('responseStateOf a run this viewer does not decide', () => {
  it('says who it waits for', () => {
    expect(responseStateOf(waiting('HOD'))).toBe('with_head');
    expect(responseStateOf(waiting('PC'))).toBe('with_pc');
  });

  it('counts all of those as undecided, and nothing else', () => {
    expect((['with_head', 'with_pc'] as const).every(isUndecided)).toBe(true);
    expect((['approved', 'submitted', 'sent_back', 'missed'] as const).some(isUndecided)).toBe(false);
  });
});
