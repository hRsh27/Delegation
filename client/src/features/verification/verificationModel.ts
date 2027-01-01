import { scoresOf } from '../checklist/pointsScore';
import { personPhotos } from '../checklist/teamCheckPhotos';
import { conditionalPhoto, itemFlags, photoBreakdown } from '../checklist/instance/reviewFlags';
import type { ChecklistInstance } from '../../api/checklistInstances';

export const UNASSIGNED = '__unassigned__';
export type QueueTab = 'all' | 'checklists' | 'tickets' | 'delegations';
export type SortKey = 'oldest' | 'newest' | 'score';

export const DAY_MS = 86_400_000;

export interface ChecklistRisk {
  completion: number;
  compliance: number | null;
  badAnswers: number;
  missingPhotos: number;
  reusedPhotos: number;
  oldPhotos: number;
  weakPhotos: number;
  sentBackTimes: number;
  ticketsRaised: number;
  criticalFailed: number;
  photosNeeded: number;
  photosHave: number;
  /** Every general photo on the run, including questions that did not ask for one. */
  photosTaken: number;
  needsLookCount: number;
  scored: number;
  good: number;
  answered: number;
  totalQuestions: number;
  clean: boolean;
  needsAttention: boolean;
}

export const computeRisk = (instance: Pick<ChecklistInstance, 'items' | 'scoringMode'>): ChecklistRisk => {
  const scores = scoresOf(instance);
  let badAnswers = 0;
  let missingPhotos = 0;
  let reusedPhotos = 0;
  let oldPhotos = 0;
  let weakPhotos = 0;
  let sentBackTimes = 0;
  let ticketsRaised = 0;
  let photosNeeded = 0;
  let photosHave = 0;
  let photosTaken = 0;
  let needsLookCount = 0;
  for (const item of instance.items) {
    const flags = itemFlags(item);
    if (flags.bad) badAnswers += 1;
    if (flags.missingPhotos) missingPhotos += 1;
    if (flags.reusedPhoto) reusedPhotos += 1;
    if (flags.oldPhoto) oldPhotos += 1;
    if (flags.weakPhoto) weakPhotos += 1;
    if (flags.needsLook) needsLookCount += 1;
    const raised = item.reviewTicketId ? 1 : 0;
    ticketsRaised += raised;
    sentBackTimes += Math.max(0, item.sendBackCount - raised);
    photosTaken += (item.images ?? []).length;
    const askedOnAnswer = conditionalPhoto(item);
    if (item.itemType === 'AUDIT') {
      // A team check takes its photos person by person.
      for (const person of item.isNotApplicable ? [] : item.submissions ?? []) {
        photosTaken += person.images?.length ?? 0;
        const { required, left } = personPhotos(item, person);
        if (person.isNotApplicable || required === 0) continue;
        photosNeeded += 1;
        if (left === 0) photosHave += 1;
      }
    } else if (!item.isNotApplicable && item.requiredImageCount > 0) {
      photosNeeded += 1;
      if (photoBreakdown(item).qualifying >= item.requiredImageCount) photosHave += 1;
    } else if (askedOnAnswer) {
      photosNeeded += 1;
      if (askedOnAnswer.has) photosHave += 1;
    }
  }
  const criticalFailed = scores.criticalFailed;
  const needsAttention = badAnswers > 0 || missingPhotos > 0 || reusedPhotos > 0 || oldPhotos > 0 || weakPhotos > 0 || sentBackTimes > 0 || ticketsRaised > 0 || criticalFailed > 0;
  const compliant = scores.compliance === null || scores.compliance === 100;
  return {
    completion: scores.completion,
    compliance: scores.compliance,
    badAnswers,
    missingPhotos,
    reusedPhotos,
    oldPhotos,
    weakPhotos,
    sentBackTimes,
    ticketsRaised,
    criticalFailed,
    photosNeeded,
    photosHave,
    photosTaken,
    needsLookCount,
    scored: scores.scored,
    good: scores.good,
    answered: scores.done,
    totalQuestions: scores.total,
    clean: compliant && !needsAttention,
    needsAttention,
  };
};

export interface ChecklistRow {
  id: string;
  instance: ChecklistInstance;
  risk: ChecklistRisk;
  waitingSince: number;
  dayKey: string;
  periodText: string;
  multiDay: boolean;
  deptIds: string[];
  deptName: string;
  storeName: string | null;
  assigneeNames: string[];
  /** The team head who approved it, when one did. */
  headName: string | null;
  haystack: string;
}

/** Whether the viewer decides this run, not only watches a late department head. */
export const isDecidable = (row: Pick<ChecklistRow, 'instance'>): boolean => row.instance.canDecide !== false;

export const waitingSinceOf = (instance: Pick<ChecklistInstance, 'submittedAt' | 'periodStart'>): number =>
  new Date(instance.submittedAt ?? instance.periodStart).getTime();

export const formatWaiting = (since: number, now: number): string => {
  const diff = Math.max(0, now - since);
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return '<1 hour';
  if (hours < 24) return `${hours} ${hours === 1 ? 'hour' : 'hours'}`;
  const days = Math.floor(diff / DAY_MS);
  return `${days} ${days === 1 ? 'day' : 'days'}`;
};
