import { useConfirm } from '../../components/confirmDialog/ConfirmDialog';
import { useClearCompletedMutation } from './hook';
import type { Todo } from '../../api/todos';

const CLEAR_BATCH_MAX = 500;

/** Asks once, then takes the finished to-dos off the list. */
export const useClearCompleted = () => {
  const clearMut = useClearCompletedMutation();
  const confirm = useConfirm();
  const clear = async (list: readonly Todo[]) => {
    const batch = list.slice(0, CLEAR_BATCH_MAX);
    const ok = await confirm({
      title: batch.length === 1 ? 'Clear this completed to-do?' : `Clear ${batch.length} completed to-dos?`,
      description: 'They leave your list. You can undo right after.',
      confirmLabel: 'Clear',
      variant: 'danger',
      plain: true,
    });
    if (ok) clearMut.mutate(batch.map((t) => t.id));
  };
  return { clear, isClearing: clearMut.isPending };
};
