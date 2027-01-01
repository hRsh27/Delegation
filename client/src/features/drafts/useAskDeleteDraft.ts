import { useConfirm } from '../../components';
import { useIsPhone } from '../../lib/useMediaQuery';
import type { Draft, DraftKind } from '../../api/drafts';
import { useDeleteDraftMutation } from './hook';

/** Deletes a saved draft, after asking. */
export const useAskDeleteDraft = (kind: DraftKind) => {
  const { mutate } = useDeleteDraftMutation(kind);
  const confirm = useConfirm();
  const isPhone = useIsPhone();
  return async (draft: Draft) => {
    const ok = await confirm({
      title: isPhone ? 'Delete this draft?' : `Delete "${draft.title}"?`,
      description: 'This draft will be gone for good.',
      cancelLabel: isPhone ? 'Keep it' : undefined,
      plain: isPhone,
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (ok) mutate(draft.id);
  };
};
