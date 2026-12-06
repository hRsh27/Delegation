import { DAY_MS, type ChecklistRisk, type ChecklistRow } from './verificationModel';

export interface DepartmentGroup {
  key: string;
  department: string;
  store: string | null;
  rows: ChecklistRow[];
  clean: boolean;
}

/** One group per department and store, kept in the queue's own order so the riskiest groups lead. */
export const groupByDepartment = (rows: readonly ChecklistRow[]): DepartmentGroup[] => {
  const groups = new Map<string, DepartmentGroup>();
  for (const row of rows) {
    const key = `${row.deptName}|${row.storeName ?? ''}`;
    const group = groups.get(key) ?? { key, department: row.deptName, store: row.storeName, rows: [], clean: true };
    group.rows.push(row);
    group.clean = group.clean && row.risk.clean;
    groups.set(key, group);
  }
  return [...groups.values()];
};

type CountKey = 'criticalFailed' | 'badAnswers' | 'missingPhotos' | 'reusedPhotos' | 'oldPhotos' | 'weakPhotos' | 'sentBackTimes';

// The first issue that applies is the one a card shows, so the order is most serious first.
const ISSUES: readonly { key: CountKey; one: string; many: string }[] = [
  { key: 'criticalFailed', one: 'critical failed', many: 'critical failed' },
  { key: 'badAnswers', one: 'bad answer', many: 'bad answers' },
  { key: 'missingPhotos', one: 'missing photo', many: 'missing photos' },
  { key: 'reusedPhotos', one: 'reused photo', many: 'reused photos' },
  { key: 'oldPhotos', one: 'old photo', many: 'old photos' },
  { key: 'weakPhotos', one: 'weak photo', many: 'weak photos' },
  { key: 'sentBackTimes', one: 'send-back', many: 'send-backs' },
];

export const issueLabel = (risk: Pick<ChecklistRisk, CountKey>): string | null => {
  const hit = ISSUES.find((issue) => risk[issue.key] > 0);
  return hit ? `${risk[hit.key]} ${risk[hit.key] === 1 ? hit.one : hit.many}` : null;
};

export const scoreOf = (risk: Pick<ChecklistRisk, 'compliance' | 'completion'>): number => risk.compliance ?? risk.completion;

const UNITS: readonly { ms: number; suffix: string }[] = [
  { ms: DAY_MS, suffix: 'd' },
  { ms: 3_600_000, suffix: 'h' },
  { ms: 60_000, suffix: 'm' },
];

export const timeAgo = (since: number, now: number): string => {
  const diff = Math.max(0, now - since);
  const unit = UNITS.find((u) => diff >= u.ms);
  return unit ? `${Math.floor(diff / unit.ms)}${unit.suffix} ago` : 'just now';
};
