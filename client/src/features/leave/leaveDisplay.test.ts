import { describe, expect, it } from 'vitest';
import type { LeaveEntry } from '../../api/leave';
import { joinReason, leaveDays, leaveGroupOf, leaveRange, leaveStatusOf, overlaps, quickLeaves, splitReason } from './leaveDisplay';

const today = '2027-01-01';
const entry = (over: Partial<LeaveEntry>): LeaveEntry => ({
  id: 'l1', userId: 'u1', userName: 'Arjun Mehta', departmentId: 'd1', departmentName: 'Repairs', startDate: '2027-01-04', endDate: '2027-01-06', dayPart: 'FULL', status: 'PENDING',
  reason: null, declineNote: null, createdByName: null, hodApprovedByName: null, decidedByName: null, decidedAt: null, autoApproved: false, decideBy: null,
  createdAt: '2026-12-30T00:00:00Z', openTickets: 0, openDelegations: 0, mine: false, awaitsHod: true, canDecide: false, canRemove: false, ...over,
});

describe('leave reasons', () => {
  it('splits what joinReason stored', () => {
    expect(splitReason(joinReason('Family', ' Wedding '))).toEqual({ kind: 'Family', remark: 'Wedding' });
    expect(splitReason('Sick')).toEqual({ kind: 'Sick', remark: '' });
  });
  it('keeps free text from older leave as the remark', () => {
    expect(splitReason('Travelling home')).toEqual({ kind: null, remark: 'Travelling home' });
    expect(splitReason(null)).toEqual({ kind: null, remark: '' });
  });
});

describe('leaveGroupOf', () => {
  it('puts what this person decides first and their own requests together', () => {
    expect(leaveGroupOf(entry({ canDecide: true }), today, false)).toBe('decide');
    expect(leaveGroupOf(entry({}), today, false)).toBe('waiting');
    expect(leaveGroupOf(entry({ mine: true }), today, false)).toBe('mine');
  });
  it('sorts approved leave by when it is, and declined leave under the last 30 days', () => {
    expect(leaveGroupOf(entry({ status: 'APPROVED' }), today, false)).toBe('coming');
    expect(leaveGroupOf(entry({ status: 'APPROVED', startDate: '2026-12-31' }), today, false)).toBe('now');
    expect(leaveGroupOf(entry({ status: 'DECLINED' }), today, false)).toBe('recent');
  });
  it('keeps all of their own leave together for someone who sees no requests', () => {
    expect(leaveGroupOf(entry({ mine: true, status: 'APPROVED' }), today, true)).toBe('mine');
  });
});

it('says who a request waits for', () => {
  expect(leaveStatusOf(entry({ canDecide: true }), today).label).toBe('Waiting for you');
  expect(leaveStatusOf(entry({}), today).label).toBe('Waiting for the team head');
  expect(leaveStatusOf(entry({ awaitsHod: false }), today).label).toBe('Waiting for Admin or PC');
});

describe('half a day', () => {
  const half = entry({ startDate: today, endDate: today, dayPart: 'FIRST_HALF', status: 'APPROVED' });
  it('says which half instead of counting a day', () => {
    expect(leaveDays(half)).toBe('Half day');
    expect(leaveRange(half)).toMatch(/, first half$/);
    expect(leaveStatusOf(half, today).label).toBe('Off today, first half');
  });
  it('leaves the other half free', () => {
    expect(overlaps(half, entry({ startDate: today, endDate: today, dayPart: 'SECOND_HALF' }))).toBe(false);
    expect(overlaps(half, entry({ startDate: today, endDate: today }))).toBe(true);
  });
});

describe('quickLeaves', () => {
  const week = (day: string, value: string) => quickLeaves(day).find((p) => p.value === value);
  it('runs a week from Monday to Saturday', () => {
    expect(week('2027-01-06', 'week')).toMatchObject({ from: '2027-01-06', to: '2027-01-09' });
    expect(week('2027-01-06', 'nextWeek')).toMatchObject({ from: '2027-01-11', to: '2027-01-16' });
    expect(week('2027-01-10', 'nextWeek')).toMatchObject({ from: '2027-01-11', to: '2027-01-16' });
  });
  it('never offers the same days twice', () => {
    expect(week('2027-01-09', 'week')).toBeUndefined();
    expect(week('2027-01-10', 'week')).toBeUndefined();
    expect(week('2027-01-07', 'week')).toBeUndefined();
  });
});
