import { describe, expect, it } from 'vitest';
import { isPastAudit } from './checklistDisplay';

type Run = Parameters<typeof isPastAudit>[0];
const run = (extra: Partial<Run> = {}): Run => ({
  recurrence: 'DAILY', scoringMode: 'POINTS', verificationStatus: 'NOT_SUBMITTED',
  periodStart: '2026-12-28T00:00:00.000Z', periodEnd: '2026-12-29T00:00:00.000Z', items: [{ isDone: false }], ...extra,
}) as Run;

describe('isPastAudit', () => {
  const nextMorning = Date.parse('2026-12-29T04:00:00.000Z');
  const sameDay = Date.parse('2026-12-28T10:00:00.000Z');
  const sent = { verificationStatus: 'APPROVED', submittedAt: '2026-12-28T06:00:00.000Z', items: [{ isDone: true }] } as Partial<Run>;

  it('is one that was filled or missed on an earlier day', () => {
    expect([run(), run(sent)].map((r) => isPastAudit(r, sameDay))).toEqual([false, false]);
    expect([run(), run(sent)].map((r) => isPastAudit(r, nextMorning))).toEqual([true, true]);
  });

  it('is never a checklist, or an audit still to be sent in', () => {
    expect(isPastAudit(run({ ...sent, scoringMode: 'RULE' }), nextMorning)).toBe(false);
    expect(isPastAudit(run({ items: [{ isDone: true }] as Run['items'] }), nextMorning)).toBe(false);
    expect(isPastAudit(run({ ...sent, verificationStatus: 'REJECTED' }), nextMorning)).toBe(false);
  });
});
