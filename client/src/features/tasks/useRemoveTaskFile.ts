import { useConfirm } from '../../components/confirmDialog';
import { useDeleteTaskAttachmentMutation } from './hook';

/** Asks first, then takes a file off the delegation, wherever it is shown. */
export const useRemoveTaskFile = () => {
  const remove = useDeleteTaskAttachmentMutation();
  const confirm = useConfirm();

  const removeFile = async (id: string) => {
    const ok = await confirm({
      title: 'Remove this file?',
      description: 'It will be taken off the delegation for everyone.',
      confirmLabel: 'Remove file',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (ok) remove.mutate(id);
  };

  return { removeFile, isRemoving: remove.isPending };
};
