import { describe, expect, it } from 'vitest';
import { runCadenceLabel } from './checklistDisplay';

describe('runCadenceLabel', () => {
  it('names a daily run that spans several days an exhibition', () => {
    expect(runCadenceLabel({ recurrence: 'DAILY', periodStart: '2026-12-08T00:00:00.000Z', periodEnd: '2026-12-12T00:00:00.000Z' })).toBe('Exhibition');
  });

  it('names a fresh-each-day exhibition run an exhibition', () => {
    expect(runCadenceLabel({ recurrence: 'DAILY', periodStart: '2026-12-09T00:00:00.000Z', periodEnd: '2026-12-10T00:00:00.000Z', exhibition: true })).toBe('Exhibition');
  });

  it('keeps Daily for a one-day run', () => {
    expect(runCadenceLabel({ recurrence: 'DAILY', periodStart: '2026-12-09T00:00:00.000Z', periodEnd: '2026-12-10T00:00:00.000Z' })).toBe('Daily');
  });

  it('keeps other recurrences as they are', () => {
    expect(runCadenceLabel({ recurrence: 'WEEKLY', periodStart: '2026-12-07T00:00:00.000Z', periodEnd: '2026-12-08T00:00:00.000Z' })).toBe('Weekly');
  });
});
