import type { AuditBoardEntry, AuditCounts, AuditRunSort } from '../../../api/checklistInstances';
import { groupStores, sumOf, type StoreGroup } from '../storeBoard/groupStores';

/** One audit with its counts over every store. */
export type AuditGroup = StoreGroup<AuditBoardEntry> & AuditCounts;

/** The average over every audit with a score, so a store with more of them weighs more. */
export const averageOf = (entries: readonly AuditBoardEntry[]): number | null => {
  const scored = sumOf(entries, 'scored');
  if (!scored) return null;
  return Math.round((entries.reduce((sum, e) => sum + (e.averagePct ?? 0) * e.scored, 0) / scored) * 10) / 10;
};

const byName = (a: AuditGroup, b: AuditGroup) => a.name.localeCompare(b.name);
/** An audit without marks yet comes last either way. */
const byMarks = (direction: 1 | -1) => (a: AuditGroup, b: AuditGroup) =>
  Number(a.averagePct === null) - Number(b.averagePct === null) || direction * ((a.averagePct ?? 0) - (b.averagePct ?? 0)) || byName(a, b);

const ORDER: Record<AuditRunSort, (a: AuditGroup, b: AuditGroup) => number> = {
  recent: (a, b) => b.latestDay.localeCompare(a.latestDay) || byName(a, b),
  low: byMarks(1),
  high: byMarks(-1),
  title: byName,
};

export const auditGroups = (entries: readonly AuditBoardEntry[], sort: AuditRunSort = 'recent'): AuditGroup[] =>
  groupStores(entries).map((group) => ({
    ...group,
    total: sumOf(group.stores, 'total'),
    filled: sumOf(group.stores, 'filled'),
    open: sumOf(group.stores, 'open'),
    missed: sumOf(group.stores, 'missed'),
    scored: sumOf(group.stores, 'scored'),
    averagePct: averageOf(group.stores),
  })).sort(ORDER[sort]);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** How it went in a few words, such as "12 of 14 filled, 86% marks". */
export const auditLine = ({ filled, total, averagePct }: AuditCounts): string =>
  [`${filled} of ${total} filled`, averagePct !== null && `${averagePct}% marks`].filter(Boolean).join(' · ');

export const auditsText = (n: number): string => plural(n, 'audit', 'audits');
