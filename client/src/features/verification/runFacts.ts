import type { ChecklistRisk } from './verificationModel';

type CountKey = 'criticalFailed' | 'badAnswers' | 'missingPhotos' | 'reusedPhotos' | 'oldPhotos' | 'weakPhotos' | 'sentBackTimes';

// The first issue that applies is the one a row names, so the order is most serious first.
const ISSUES: readonly { key: CountKey; one: string; many: string }[] = [
  { key: 'criticalFailed', one: 'critical failed', many: 'critical failed' },
  { key: 'badAnswers', one: 'bad answer', many: 'bad answers' },
  { key: 'missingPhotos', one: 'missing photo', many: 'missing photos' },
  { key: 'reusedPhotos', one: 'reused photo', many: 'reused photos' },
  { key: 'oldPhotos', one: 'old photo', many: 'old photos' },
  { key: 'weakPhotos', one: 'weak photo', many: 'weak photos' },
  { key: 'sentBackTimes', one: 'send-back', many: 'send-backs' },
];

/** The most serious issue in words, and how many other kinds there are. Null for a run with none. */
export const issueLabel = (risk: Pick<ChecklistRisk, CountKey>): string | null => {
  const hits = ISSUES.filter((issue) => risk[issue.key] > 0);
  if (hits.length === 0) return null;
  const [{ key, one, many }] = hits;
  const more = hits.length - 1;
  return `${risk[key]} ${risk[key] === 1 ? one : many}${more > 0 ? ` +${more}` : ''}`;
};
