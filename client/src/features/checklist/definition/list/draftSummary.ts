import type { Draft } from '../../../../api/drafts';
import type { ChecklistDefinition, ChecklistRecurrence } from '../../../../api/checklistDefinitions';
import { RECURRENCE_REGISTRY } from '../../recurrenceRegistry';

export interface DraftSummary {
  schedule: Pick<ChecklistDefinition, 'recurrence' | 'activeWeekdays' | 'occurrenceDays' | 'scoringMode'> & { endDate: string | null };
  storeIds: string[];
  questionCount: number;
}

const listOf = <T,>(value: unknown, isItem: (item: unknown) => item is T): T[] => (Array.isArray(value) ? value.filter(isItem) : []);
const isText = (value: unknown): value is string => typeof value === 'string';
const isNumber = (value: unknown): value is number => typeof value === 'number';
const isQuestion = (value: unknown): value is { label: string } =>
  typeof value === 'object' && value !== null && 'label' in value && isText(value.label) && value.label.trim() !== '';
const isRecurrence = (value: unknown): value is ChecklistRecurrence => isText(value) && value in RECURRENCE_REGISTRY;

/** What a card can say about a checklist that is still being made. A draft may be old or half filled in, so nothing is taken for granted. */
export const draftSummary = ({ payload }: Pick<Draft, 'payload'>): DraftSummary => ({
  schedule: {
    recurrence: isRecurrence(payload.recurrence) ? payload.recurrence : 'DAILY',
    scoringMode: payload.scoringMode === 'POINTS' ? 'POINTS' : 'RULE',
    activeWeekdays: listOf(payload.activeWeekdays, isNumber),
    occurrenceDays: listOf(payload.occurrenceDays, isNumber),
    endDate: isText(payload.endDate) && payload.endDate ? payload.endDate : null,
  },
  storeIds: listOf(payload.storeIds, isText),
  questionCount: listOf(payload.itemDrafts, isQuestion).length,
});
