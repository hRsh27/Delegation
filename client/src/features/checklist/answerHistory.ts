import type { ChecklistInstanceItem, ChecklistInstanceItemSubmission, ChecklistInstanceItemSubmissionAccessory } from '../../api/checklistInstances';
import { describeAnswer } from './instance/reviewEdits';

export interface AnswerChange {
  itemId: string;
  isDone: boolean;
  numericValue?: number;
  booleanAnswer?: 'YES' | 'NO';
  textValue?: string;
  dateValue?: string;
  gpsLat?: number;
  gpsLng?: number;
  gpsAccuracy?: number;
  signatureValue?: string;
  secondSignatureValue?: string;
  conditionalReasonValue?: string;
  remarks?: string | null;
  notApplicable?: boolean;
}

const LABEL_MAX = 48;

/** "Is the floor clean?" in quotes, cut short so a message stays on a line or two. */
export const quoted = (text: string) => {
  const clean = text.trim();
  return `“${clean.length > LABEL_MAX ? `${clean.slice(0, LABEL_MAX - 1).trimEnd()}…` : clean}”`;
};

const isRemarkOnly = ({ itemId: _itemId, isDone, remarks, ...values }: AnswerChange, before: ChecklistInstanceItem) =>
  remarks !== undefined && isDone === before.isDone && Object.values(values).every((v) => v === undefined);

/** The change that puts a question back exactly as it was. */
export const answerBefore = (before: ChecklistInstanceItem, change: AnswerChange): AnswerChange => {
  const base = { itemId: before.id, isDone: before.isDone, remarks: before.remarks ?? null };
  if (!before.isDone || isRemarkOnly(change, before)) return base;
  if (before.isNotApplicable) return { ...base, notApplicable: true };
  return {
    ...base,
    numericValue: before.numericValue ?? undefined,
    booleanAnswer: before.booleanAnswer ?? undefined,
    textValue: before.textValue ?? undefined,
    dateValue: before.dateValue ?? undefined,
    gpsLat: before.gpsLat ?? undefined,
    gpsLng: before.gpsLng ?? undefined,
    gpsAccuracy: before.gpsAccuracy ?? undefined,
    signatureValue: before.signatureValue ?? undefined,
    secondSignatureValue: before.secondSignatureValue ?? undefined,
    conditionalReasonValue: before.conditionalReasonValue ?? undefined,
  };
};

/** Names a change for the Undo and Redo buttons: Yes on “Is the floor clean?”. */
export const answerChangeLabel = (before: ChecklistInstanceItem, change: AnswerChange): string => {
  const question = quoted(before.label);
  if (isRemarkOnly(change, before)) return `Remark on ${question}`;
  if (!change.isDone) return `Reopened ${question}`;
  if (change.notApplicable) return `N/A on ${question}`;
  if (change.booleanAnswer) return `${describeAnswer({ isDone: true, isNotApplicable: false, booleanAnswer: change.booleanAnswer }, before.itemType)} on ${question}`;
  return `Answer to ${question}`;
};

const nameOf = ({ userId }: ChecklistInstanceItemSubmission) => [userId?.firstName, userId?.lastName].filter(Boolean).join(' ') || 'Unknown person';

/** One tick reads "Name badge ticked, Asha Sharma"; Select all reads "3 items ticked, Asha Sharma". */
export const ticksChangeLabel = (before: ChecklistInstanceItemSubmission, after: readonly ChecklistInstanceItemSubmissionAccessory[]): string => {
  const was = new Map(before.accessories.map((a) => [a.name, a.checked]));
  const changed = after.filter((a) => was.get(a.name) !== a.checked);
  const what = changed.length === 1 ? `${changed[0].name} ${changed[0].checked ? 'ticked' : 'unticked'}` : `${changed.length} items ticked`;
  return `${what}, ${nameOf(before)}`;
};

export const personChangeLabel = (before: ChecklistInstanceItemSubmission, change: { isDone: boolean; notApplicable?: boolean }): string => {
  const name = nameOf(before);
  if (!change.isDone) return `Reopened ${name}`;
  return change.notApplicable ? `N/A for ${name}` : `Check of ${name}`;
};

export const personFieldLabel = (before: ChecklistInstanceItemSubmission, field: 'Remark' | 'Dress type') => `${field} for ${nameOf(before)}`;
