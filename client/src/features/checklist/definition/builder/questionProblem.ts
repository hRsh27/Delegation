import { draftProblem } from '../../questionTypes/model';
import type { ItemDraft } from '../itemDraft';

export const questionProblem = (draft: ItemDraft, validPersonIds?: ReadonlySet<string> | null): string | null =>
  draft.label.trim()
    ? draftProblem(draft, { storePersonIds: validPersonIds ?? null })
    : 'Type the question staff will see. Without one it won’t be saved.';
