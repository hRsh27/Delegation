import type { ChecklistRevision, ChecklistRevisionChange } from '../../../../api/checklistDefinitions';

const NAMES_SHOWN = 5;

export const revisionLabel = (count: number): string => (count === 0 ? 'Not revised yet' : count === 1 ? 'Revision' : 'Revisions');

/** The first save is version 1, so version 2 is the first revision. */
export const revisionNumber = (entry: Pick<ChecklistRevision, 'action' | 'version'>): number | null =>
  entry.action === 'revised' && entry.version !== null ? entry.version - 1 : null;

export const namesText = (names: string[]): string =>
  names.length > NAMES_SHOWN + 1 ? `${names.slice(0, NAMES_SHOWN).join(', ')} and ${names.length - NAMES_SHOWN} more` : names.join(', ');

const KIND_WORD = { added: 'added', removed: 'removed', changed: 'changed' } as const;

/** The small line above or below a change that says what kind it is. */
export const changeCaption = ({ group, kind, names, parts, label }: ChecklistRevisionChange): string => {
  if (names) return `${label} · ${KIND_WORD[kind]}`;
  if (parts || (group === 'questions' && kind !== 'changed')) return `Question ${KIND_WORD[kind]}`;
  return label;
};
