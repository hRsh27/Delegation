import { describe, expect, it } from 'vitest';
import { hodWaitOfLeave } from './leaveDisplay';

const createdAt = '2026-12-01T05:00:00.000Z';
const waiting = { status: 'PENDING' as const, mine: false, awaitsHod: true, createdAt };
const now = Date.parse('2026-12-12T05:00:00.000Z');

describe('hodWaitOfLeave', () => {
  it('calls out a request the HOD has kept too long', () => {
    expect(hodWaitOfLeave(waiting, now)).toEqual({ days: 11, veryLate: true });
  });

  it("leaves out decided leave, the person's own, and requests no HOD can decide", () => {
    expect(hodWaitOfLeave({ ...waiting, status: 'APPROVED' }, now)).toBeNull();
    expect(hodWaitOfLeave({ ...waiting, mine: true }, now)).toBeNull();
    expect(hodWaitOfLeave({ ...waiting, awaitsHod: false }, now)).toBeNull();
  });
});
