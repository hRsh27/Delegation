import { describe, expect, it } from 'vitest';
import { worksOnAudit } from './answerRights';

describe('worksOnAudit', () => {
  it('lets Admin and PC work on any audit, but not on a checklist', () => {
    expect(worksOnAudit('ADMIN', { scoringMode: 'POINTS' })).toBe(true);
    expect(worksOnAudit('PC', { scoringMode: 'POINTS' })).toBe(true);
    expect(worksOnAudit('PC', { scoringMode: 'RULE' })).toBe(false);
    expect(worksOnAudit('MANAGER', { scoringMode: 'POINTS' })).toBe(false);
  });

  it('leaves an audit a PC fills to its own person and the admin', () => {
    expect(worksOnAudit('PC', { scoringMode: 'POINTS', coordinatorRun: true })).toBe(false);
    expect(worksOnAudit('ADMIN', { scoringMode: 'POINTS', coordinatorRun: true })).toBe(true);
  });
});
