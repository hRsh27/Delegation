import { useConfirm } from '../../components';
import type { Draft, DraftKind } from '../../api/drafts';
import { useDeleteDraftMutation } from './hook';

/** Deletes a saved draft, after asking. */
export const useAskDeleteDraft = (kind: DraftKind) => {
  const { mutate } = useDeleteDraftMutation(kind);
  const confirm = useConfirm();
  return async (draft: Draft) => {
    const ok = await confirm({
      title: `Delete "${draft.title}"?`,
      description: 'This draft will be gone for good.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (ok) mutate(draft.id);
  };
};
