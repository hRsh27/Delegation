import { describe, expect, it } from 'vitest';
import type { AuditBoardEntry } from '../../../api/checklistInstances';
import { auditScoresById } from './auditScores';

const entry = (definitionId: string, over: Partial<AuditBoardEntry> = {}): AuditBoardEntry =>
  ({ definitionId, storeId: 's1', name: 'Uniform', storeName: 'Solan', latestDay: '2026-12-30', total: 0, filled: 0, open: 0, missed: 0, scored: 0, averagePct: null, ...over });

describe('auditScoresById', () => {
  it('puts the stores of one audit together, a store with more audits weighing more', () => {
    const scores = auditScoresById([
      entry('a', { filled: 3, missed: 0, scored: 3, averagePct: 90 }),
      entry('a', { storeId: 's2', filled: 0, missed: 1, scored: 1, averagePct: 50 }),
      entry('b', { filled: 1, scored: 1, averagePct: 100 }),
    ]);
    expect(scores.get('a')).toEqual({ auditScore: 80, fillScore: 75 });
    expect(scores.get('b')).toEqual({ auditScore: 100, fillScore: 100 });
  });
  it('gives no score to an audit that is still open', () =>
    expect(auditScoresById([entry('a', { open: 2, total: 2 })]).get('a')).toEqual({ auditScore: null, fillScore: null }));
});
