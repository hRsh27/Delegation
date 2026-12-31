import { describe, expect, it } from 'vitest';
import { instanceClosing, instanceDeadline, instanceLateUntilLabel, isInstanceInLateWindow } from './checklistDisplay';

const DAY_MS = 86_400_000;
const week = { periodStart: '2026-12-27T00:00:00.000Z', periodEnd: '2026-12-28T00:00:00.000Z', opensTime: null, cutoffTime: null, lateUntilTime: null, staysOpen: true };

describe('one that stays open', () => {
  it('closes after its late days when it has any, as an audit does', () => {
    const audit = { ...week, lateDays: 3 };
    const due = instanceDeadline(audit);
    expect(instanceClosing(audit)).toBe(due + 3 * DAY_MS);
    expect(isInstanceInLateWindow(audit, false, due + 2 * DAY_MS)).toBe(true);
    expect(isInstanceInLateWindow(audit, false, due + 3 * DAY_MS)).toBe(false);
    expect(instanceLateUntilLabel(audit)).toMatch(/^the end of .*30/);
  });

  it('never closes without them', () => {
    const checklist = { ...week, lateDays: 0 };
    expect(isInstanceInLateWindow(checklist, false, instanceDeadline(checklist) + 400 * DAY_MS)).toBe(true);
    expect(instanceLateUntilLabel(checklist)).toBeNull();
  });
});
