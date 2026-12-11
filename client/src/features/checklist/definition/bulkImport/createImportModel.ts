import type { AnswerMode, CreateImportGroupPreview, CreateImportGroupPayload, CreateImportPublishPayload } from '../../../../api/checklistCreateImport';
import type { ChecklistRecurrence } from '../../../../api/checklistDefinitions';
import { NEEDS_OPTIONS, parseOptions } from './answerTypes';
import { DEFAULT_CUTOFF_TIME, DEFAULT_LATE_UNTIL_TIME, DEFAULT_OPENS_TIME } from '../builder/builderModel';

// Pure state for the bulk create import, kept out of the components so it can be tested on its own.

export type ImportStep = 'upload' | 'review' | 'schedule' | 'done';
export type ResponseMode = 'SHARED' | 'PER_DEPARTMENT' | 'PER_USER';

export const SUPPORTED_RECURRENCES: readonly ChecklistRecurrence[] = ['DAILY', 'WEEKLY', 'MONTHLY', 'QUARTERLY', 'YEARLY', 'ONE_TIME'];
const TIMED: ReadonlySet<ChecklistRecurrence | ''> = new Set(['DAILY', 'ONE_TIME']);

export type EditableItem = { id: string; label: string; answer: AnswerMode; optionsText: string; conflict: boolean };

export type EditableGroup = {
  key: string;
  name: string;
  recurrence: ChecklistRecurrence | '';
  excluded: boolean;
  items: EditableItem[];
  personIds: string[];
  storeIds: string[];
  opensTime: string;
  cutoffTime: string;
  lateUntilTime: string;
  dueDate: string | null;
  earlyDays: number | null;
  lateDays: number | null;
  timeConflict: boolean;
  timeProblems: string[];
};

// Which questions a "set type" applies to: all, one checklist's, or a picked set.
export type AnswerScope = { groupKey?: string; itemIds?: ReadonlySet<string> };

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const isRecurrence = (value: ChecklistRecurrence | null): value is ChecklistRecurrence =>
  value !== null && SUPPORTED_RECURRENCES.includes(value);

export const toEditable = (g: CreateImportGroupPreview): EditableGroup => ({
  key: g.key,
  name: g.checklistName,
  recurrence: isRecurrence(g.recurrence) ? g.recurrence : '',
  excluded: false,
  items: g.items.map((i, index) => ({ id: `${g.key}#${index}`, label: i.label, answer: i.answer, optionsText: i.options.join(' | '), conflict: i.conflict })),
  personIds: g.personIds,
  storeIds: g.storeIds,
  opensTime: g.opensTime ?? '',
  cutoffTime: g.cutoffTime ?? '',
  lateUntilTime: g.lateUntilTime ?? '',
  dueDate: g.dueDate,
  earlyDays: g.earlyDays,
  lateDays: g.lateDays,
  timeConflict: g.timeConflict,
  timeProblems: g.timeProblems,
});

export const needsMoreOptions = (item: Pick<EditableItem, 'answer' | 'optionsText'>) =>
  NEEDS_OPTIONS.has(item.answer) && parseOptions(item.optionsText).length < 2;

// Checked in order; the first that fails is the one shown.
const GROUP_RULES: readonly { fails: (g: EditableGroup) => boolean; message: (g: EditableGroup) => string }[] = [
  { fails: (g) => !g.name.trim(), message: () => 'Needs a checklist name' },
  { fails: (g) => !g.recurrence, message: () => 'Pick how often it runs' },
  { fails: (g) => g.items.length === 0, message: () => 'Needs at least one question' },
  { fails: (g) => g.items.some(needsMoreOptions), message: (g) => `"${g.items.find(needsMoreOptions)?.label}" needs at least two options` },
  { fails: (g) => g.storeIds.length === 0, message: () => 'Pick at least one store' },
  { fails: (g) => g.personIds.length === 0, message: () => 'Pick at least one person' },
];

export const groupProblem = (g: EditableGroup): string | null => {
  const rule = GROUP_RULES.find((r) => r.fails(g));
  return rule ? rule.message(g) : null;
};

export const isTimed = (g: Pick<EditableGroup, 'recurrence'>) => TIMED.has(g.recurrence);

const clock12 = (hhmm: string) => {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

export const timeWindowLabel = (g: Pick<EditableGroup, 'opensTime' | 'cutoffTime' | 'lateUntilTime'>): string => {
  if (!g.opensTime && !g.cutoffTime) return 'Default times';
  const window = `${g.opensTime ? clock12(g.opensTime) : 'Start of day'} – ${g.cutoffTime ? clock12(g.cutoffTime) : 'end of day'}`;
  return g.lateUntilTime ? `${window}, late till ${clock12(g.lateUntilTime)}` : window;
};

const inScope = (g: EditableGroup, item: EditableItem, scope: AnswerScope) =>
  (scope.groupKey === undefined || scope.groupKey === g.key) && (!scope.itemIds || scope.itemIds.has(item.id));

export const setAnswer = (groups: EditableGroup[], answer: AnswerMode, scope: AnswerScope): EditableGroup[] =>
  groups.map((g) => ({
    ...g,
    items: g.items.map((it) => (inScope(g, it, scope) ? { ...it, answer, conflict: false } : it)),
  }));

// Proof is the photo on Yes/Pass and remark on No/Fail. Turning it on or off keeps the question's own type.
const PROOF_PAIRS: readonly (readonly [plain: AnswerMode, proof: AnswerMode])[] = [
  ['YES_NO', 'YES_PHOTO_NO_REMARKS'],
  ['PASS_FAIL', 'PASS_PHOTO_FAIL_REMARKS'],
];
const ADD_PROOF = new Map(PROOF_PAIRS.map(([plain, proof]) => [plain, proof]));
const DROP_PROOF = new Map(PROOF_PAIRS.map(([plain, proof]) => [proof, plain]));

// The type a question becomes, or null when proof does not apply or is already as asked.
export const proofSwap = (answer: AnswerMode, on: boolean): AnswerMode | null =>
  (on ? ADD_PROOF : DROP_PROOF).get(answer) ?? null;

export const countProofChanges = (groups: EditableGroup[], on: boolean, scope: AnswerScope): number =>
  groups.reduce((n, g) => n + g.items.filter((it) => inScope(g, it, scope) && proofSwap(it.answer, on)).length, 0);

export const setProof = (groups: EditableGroup[], on: boolean, scope: AnswerScope): EditableGroup[] =>
  groups.map((g) => ({
    ...g,
    items: g.items.map((it) => {
      const next = inScope(g, it, scope) ? proofSwap(it.answer, on) : null;
      return next ? { ...it, answer: next, conflict: false } : it;
    }),
  }));

const mapItem = (groups: EditableGroup[], key: string, id: string, fn: (item: EditableItem) => EditableItem | null) =>
  groups.map((g) => (g.key !== key ? g : {
    ...g,
    items: g.items.flatMap((i) => (i.id !== id ? [i] : [fn(i)].filter((x): x is EditableItem => x !== null))),
  }));

export const setOptions = (groups: EditableGroup[], key: string, id: string, optionsText: string) =>
  mapItem(groups, key, id, (i) => ({ ...i, optionsText }));

export const removeItem = (groups: EditableGroup[], key: string, id: string) => mapItem(groups, key, id, () => null);

export const toggleIds = (selected: ReadonlySet<string>, ids: readonly string[], on: boolean): ReadonlySet<string> => {
  const next = new Set(selected);
  ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
  return next;
};

export const toGroupPayload = (g: EditableGroup): CreateImportGroupPayload => ({
  name: g.name.trim(),
  recurrence: g.recurrence as ChecklistRecurrence,
  storeIds: g.storeIds,
  assigneeIds: g.personIds,
  items: g.items.map((i) => ({ label: i.label, answer: i.answer, options: NEEDS_OPTIONS.has(i.answer) ? parseOptions(i.optionsText) : undefined })),
  opensTime: g.opensTime || undefined,
  cutoffTime: g.cutoffTime || undefined,
  lateUntilTime: g.lateUntilTime || undefined,
  ...(isTimed(g) ? {} : { dueDate: g.dueDate ?? undefined, earlyDays: g.earlyDays ?? undefined, lateDays: g.lateDays ?? undefined }),
});

const DUE_DAY_FMT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const dueDayLabel = (dayKey: string) => DUE_DAY_FMT.format(new Date(`${dayKey}T00:00:00Z`));

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

export const dueWindowLabel = (g: Pick<EditableGroup, 'recurrence' | 'dueDate' | 'earlyDays' | 'lateDays'>): string | null => {
  if (isTimed(g) || !g.recurrence) return null;
  const parts = [
    g.dueDate ? `First due ${dueDayLabel(g.dueDate)}` : 'Due from the start date',
    g.earlyDays !== null ? `shows ${days(g.earlyDays)} early` : null,
    g.lateDays !== null ? `can finish ${days(g.lateDays)} late` : null,
  ];
  return parts.filter(Boolean).join(', ');
};

// A due date the sheet gave wins; daily and one-time checklists, and dated ones with no date, start on the batch start date.
export const usesStartDate = (g: Pick<EditableGroup, 'recurrence' | 'dueDate'>) => isTimed(g) || !g.dueDate;

export const toDayKey = (d: Date | null) =>
  d ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';

// Batch-wide schedule picked after the review. Times from the sheet win over these.
export type ScheduleState = {
  startDate: string;
  opensTime: string;
  cutoffTime: string;
  lateUntilTime: string;
  responseMode: ResponseMode;
};

export const DEFAULT_SCHEDULE: ScheduleState = {
  startDate: '',
  opensTime: DEFAULT_OPENS_TIME,
  cutoffTime: DEFAULT_CUTOFF_TIME,
  lateUntilTime: DEFAULT_LATE_UNTIL_TIME,
  responseMode: 'SHARED',
};

export const toPublishPayload = (groups: EditableGroup[], schedule: ScheduleState): CreateImportPublishPayload => ({
  groups: groups.map(toGroupPayload),
  startDate: schedule.startDate ? new Date(schedule.startDate).toISOString() : undefined,
  opensTime: schedule.opensTime || undefined,
  cutoffTime: schedule.cutoffTime || undefined,
  lateUntilTime: schedule.lateUntilTime || undefined,
  responseMode: schedule.responseMode,
});
