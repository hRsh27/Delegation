import { describe, expect, it } from 'vitest';
import type { FillRing, FillRingsPerson, RingCadence } from '../../../api/exceptions';
import { arcsOf, countByStatus, personStatus, ringPeriod, ringRows, statusOf, stepRingDay } from './ringView';

const ring = (filled = 0, pending = 0, missed = 0): FillRing => ({ filled, pending, missed, waiting: [] });
const person = (name: string, rings: Partial<Record<RingCadence, FillRing>>): FillRingsPerson => ({
  userId: name, name, avatarUrl: null, departmentName: 'Sales', storeName: null,
  rings: { DAILY: ring(), WEEKLY: ring(), MONTHLY: ring(), QUARTERLY: ring(), ...rings },
});

const asha = person('Asha', { WEEKLY: ring(1), DAILY: ring(0, 0, 1), MONTHLY: ring(0, 1) });
const bina = person('Bina', { WEEKLY: ring(2) });

describe('ring status', () => {
  it('is filled only when nothing is missed or pending', () => {
    expect([ring(2), ring(1, 1), ring(1, 1, 1), ring()].map(statusOf)).toEqual(['filled', 'pending', 'missed', 'none']);
  });

  it('reads each tab on its own, and the worst ring in the full view', () => {
    expect(personStatus(asha, 'WEEKLY')).toBe('filled');
    expect(personStatus(asha, 'MONTHLY')).toBe('pending');
    expect(personStatus(asha, 'ALL')).toBe('missed');
  });
});

describe('ringRows', () => {
  it('puts people who missed first and leaves out people with nothing due in the tab', () => {
    expect(ringRows([bina, asha], 'ALL', '').map((r) => r.person.name)).toEqual(['Asha', 'Bina']);
    expect(ringRows([bina, asha], 'DAILY', '').map((r) => r.person.name)).toEqual(['Asha']);
    expect(ringRows([bina, asha], 'ALL', 'bin').map((r) => r.person.name)).toEqual(['Bina']);
    expect(countByStatus(ringRows([bina, asha], 'ALL', ''))).toEqual({ all: 2, missed: 1, pending: 0, filled: 1 });
  });
});

describe('arcsOf', () => {
  it('closes the ring for one status and leaves gaps between several', () => {
    expect(arcsOf(ring(3)).map((a) => a.length)).toEqual([102, 0, 0]);
    expect(arcsOf(ring(1, 0, 1))).toEqual([
      { status: 'filled', start: 2, length: 46 },
      { status: 'pending', start: 52, length: 0 },
      { status: 'missed', start: 52, length: 46 },
    ]);
  });
});

describe('stepping through periods', () => {
  const today = '2026-12-31';
  it('goes back to the last day of the period before and forward to today', () => {
    expect(stepRingDay('ALL', today, -1, today)).toBe('2026-12-30');
    expect(stepRingDay('MONTHLY', today, -1, today)).toBe('2026-11-30');
    expect(stepRingDay('QUARTERLY', today, -1, today)).toBe('2026-09-30');
    expect(stepRingDay('MONTHLY', '2026-11-30', 1, today)).toBe('');
  });

  it('names the period', () => {
    expect(ringPeriod('WEEKLY', today, today)).toMatchObject({ label: 'This week', isCurrent: true });
    expect(ringPeriod('MONTHLY', '2026-11-30', today)).toMatchObject({ label: 'Nov 2026', isCurrent: false });
  });
});
