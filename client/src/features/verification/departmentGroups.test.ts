import { describe, expect, it } from 'vitest';
import { groupByDepartment, issueLabel, scoreOf, timeAgo } from './departmentGroups';
import type { ChecklistRow } from './verificationModel';

const row = (id: string, deptName: string, storeName: string | null, clean: boolean) =>
  ({ id, deptName, storeName, risk: { clean } }) as unknown as ChecklistRow;

const NO_ISSUES = { criticalFailed: 0, badAnswers: 0, missingPhotos: 0, reusedPhotos: 0, oldPhotos: 0, weakPhotos: 0, sentBackTimes: 0 };

describe('groupByDepartment', () => {
  it('groups by department and store, keeping queue order', () => {
    const groups = groupByDepartment([row('a', 'ASP', 'Solan', false), row('b', 'Sales', 'Rohru', true), row('c', 'ASP', 'Solan', true)]);
    expect(groups.map((g) => [g.department, g.store, g.rows.map((r) => r.id)])).toEqual([
      ['ASP', 'Solan', ['a', 'c']],
      ['Sales', 'Rohru', ['b']],
    ]);
  });

  it('marks a group clean only when every checklist in it is clean', () => {
    const [asp, sales] = groupByDepartment([row('a', 'ASP', 'Solan', false), row('c', 'ASP', 'Solan', true), row('b', 'Sales', null, true)]);
    expect(asp.clean).toBe(false);
    expect(sales.clean).toBe(true);
  });
});

describe('issueLabel', () => {
  it('shows the most serious issue with its count', () => {
    expect(issueLabel({ ...NO_ISSUES, badAnswers: 2, reusedPhotos: 1 })).toBe('2 bad answers');
    expect(issueLabel({ ...NO_ISSUES, reusedPhotos: 1 })).toBe('1 reused photo');
  });

  it('says nothing for a clean checklist', () => {
    expect(issueLabel(NO_ISSUES)).toBeNull();
  });
});

describe('scoreOf and timeAgo', () => {
  it('uses compliance, falling back to completion', () => {
    expect(scoreOf({ compliance: 85, completion: 100 })).toBe(85);
    expect(scoreOf({ compliance: null, completion: 90 })).toBe(90);
  });

  it('writes waiting time in short form', () => {
    const now = 100 * 86_400_000;
    expect(timeAgo(now - 18 * 3_600_000, now)).toBe('18h ago');
    expect(timeAgo(now - 2 * 86_400_000, now)).toBe('2d ago');
    expect(timeAgo(now - 10_000, now)).toBe('just now');
  });
});
