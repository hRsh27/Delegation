import { describe, expect, it } from 'vitest';
import { issueLabel } from './runFacts';

const NO_ISSUES = { criticalFailed: 0, badAnswers: 0, missingPhotos: 0, reusedPhotos: 0, oldPhotos: 0, weakPhotos: 0, sentBackTimes: 0 };

describe('issueLabel', () => {
  it('names the most serious issue and counts the other kinds', () => {
    expect(issueLabel({ ...NO_ISSUES, badAnswers: 2, reusedPhotos: 1 })).toBe('2 bad answers +1');
    expect(issueLabel({ ...NO_ISSUES, reusedPhotos: 1 })).toBe('1 reused photo');
  });

  it('says nothing for a clean checklist', () => {
    expect(issueLabel(NO_ISSUES)).toBeNull();
  });
});
