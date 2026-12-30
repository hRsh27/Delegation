import { describe, expect, it } from 'vitest';
import type { AuditBoardEntry } from '../../../api/checklistInstances';
import { auditGroups, auditLine } from './auditGroups';

const entry = (name: string, storeName: string, extra: Partial<AuditBoardEntry> = {}): AuditBoardEntry => ({
  definitionId: name, storeId: storeName, name, storeName, latestDay: '2026-12-28T00:00:00.000Z', total: 4, filled: 3, open: 0, missed: 1, scored: 3, averagePct: 80, ...extra,
});

describe('auditGroups', () => {
  it('adds up the stores of one audit and weighs their marks by how many were filled', () => {
    const [group] = auditGroups([entry('Uniform', 'Rohru'), entry('Uniform', 'Solan', { total: 1, filled: 1, missed: 0, scored: 1, averagePct: 100 })]);
    expect(group).toMatchObject({ total: 5, filled: 4, missed: 1, averagePct: 85 });
    expect(auditLine(group)).toBe('4 of 5 filled · 85% marks');
  });

  it('sorts by marks with the ones still without any last', () => {
    const entries = [entry('A', 'Rohru', { filled: 0, scored: 0, averagePct: null }), entry('B', 'Rohru', { averagePct: 90 }), entry('C', 'Rohru', { averagePct: 40 })];
    const names = (sort: 'low' | 'high' | 'recent') => auditGroups(entries, sort).map((g) => g.name);
    expect(names('low')).toEqual(['C', 'B', 'A']);
    expect(names('high')).toEqual(['B', 'C', 'A']);
    expect(names('recent')).toEqual(['A', 'B', 'C']);
  });
});
