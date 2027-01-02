import { describe, expect, it } from 'vitest';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { veryCriticalRows } from './veryCriticalRuns';

/** 1:30 pm in India. */
const NOW = Date.parse('2027-01-02T08:00:00Z');

const run = (title: string, over: Partial<ChecklistInstance> = {}) => ({
  id: title, title, recurrence: 'DAILY', opensTime: '09:00', cutoffTime: '10:30', lateUntilTime: null, verificationStatus: 'NOT_SUBMITTED',
  periodStart: '2027-01-02T00:00:00.000Z', periodEnd: '2027-01-02T23:59:59.999Z', items: [{ itemType: 'YES_NO', isDone: false, isNotApplicable: false, images: [], submissions: [] }], ...over,
}) as unknown as ChecklistInstance;
const DONE = { items: [{ itemType: 'YES_NO', isDone: true, isNotApplicable: false, images: [], submissions: [] }], verificationStatus: 'PENDING_APPROVAL' } as unknown as Partial<ChecklistInstance>;

describe('veryCriticalRows', () => {
  it('lists what went wrong first, then what is still due by its closing time', () => {
    const { left, done } = veryCriticalRows([
      run('Store closing', { opensTime: '20:00', cutoffTime: '21:30' }),
      run('Store operation', { cutoffTime: '18:30' }),
      run('Shutter opening'),
      run('Store opening', DONE),
    ], NOW);
    expect(left.map(({ run: { title }, urgent }) => [title, urgent])).toEqual([['Shutter opening', true], ['Store operation', false], ['Store closing', false]]);
    expect(left[1].label).toMatch(/^Due by 6:30/);
    expect(done).toBe(1);
  });

  it('keeps a checklist that was sent back', () => {
    const { left, done } = veryCriticalRows([run('Shutter closing', { ...DONE, verificationStatus: 'REJECTED' })], NOW);
    expect(left.map((r) => r.label)).toEqual(['Sent back']);
    expect(done).toBe(0);
  });
});
