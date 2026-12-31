import type { AuditBoardEntry } from '../../../api/checklistInstances';
import { averageOf } from '../instance/auditGroups';
import { sumOf } from '../storeBoard/groupStores';
import { percentOf } from './completion/completionBands';

export interface AuditScores {
  /** The marks its audits averaged. Null when none has marks yet. */
  auditScore: number | null;
  /** The share of its audits that were filled. Ones still open are left out. */
  fillScore: number | null;
}

/** Both scores of every audit, over all its stores. */
export const auditScoresById = (entries: readonly AuditBoardEntry[]): ReadonlyMap<string, AuditScores> => {
  const byId = new Map<string, AuditBoardEntry[]>();
  for (const entry of entries) byId.set(entry.definitionId, [...(byId.get(entry.definitionId) ?? []), entry]);
  return new Map([...byId].map(([id, stores]) => {
    const filled = sumOf(stores, 'filled');
    const closed = filled + sumOf(stores, 'missed');
    return [id, { auditScore: averageOf(stores), fillScore: closed ? percentOf(filled, closed) : null }];
  }));
};
