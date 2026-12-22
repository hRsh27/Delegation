import { useState, type FormEvent } from 'react';
import { Tag as TagIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button, IconChip, InlineError, Input, Modal } from '../../../components';
import { findLabelClash } from '../../../lib/labelKey';
import { labelDotClass, suggestedLabelColor } from '../../../lib/labelColors';
import { useFinePointer } from '../../../lib/useMediaQuery';
import { ColorSwatches } from '../../tags/ColorSwatches';
import { useCreateTagMutation } from '../../tags/hook';
import type { Tag } from '../../../api/tags';
import { FormField } from '../users/FormField';

const NAME_MAX = 40;
const FORM_ID = 'new-label-form';

interface NewLabelDialogProps {
  tags: readonly Tag[];
  onClose: () => void;
}

export const NewLabelDialog = ({ tags, onClose }: NewLabelDialogProps) => {
  const createTag = useCreateTagMutation();
  const finePointer = useFinePointer();
  const [name, setName] = useState('');
  const [pickedColor, setPickedColor] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const trimmed = name.trim();
  const clash = findLabelClash(tags, trimmed);
  const color = pickedColor ?? suggestedLabelColor(trimmed || 'label').key;
  const nameError = clash
    ? `"${clash.name}" already exists. Use another name.`
    : submitted && !trimmed
      ? 'Give the label a name'
      : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!trimmed || clash || createTag.isPending) return;
    createTag.mutate(
      { name: trimmed, color },
      { onSuccess: () => { toast.success(`Label "${trimmed}" created.`); onClose(); } },
    );
  };

  return (
    <Modal
      open
      hideHeader
      onClose={onClose}
      draggable
      dirty={!!trimmed && !createTag.isPending}
      size="sm"
      title="New label"
      description="People can put it on tickets and delegations."
      footer={
        <>
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={createTag.isPending}>Cancel</Button>
          <Button type="submit" form={FORM_ID} variant="primary" size="sm" isLoading={createTag.isPending}>Create label</Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Input
          id="new-label-name"
          label="Name"
          icon={TagIcon}
          placeholder="e.g. Urgent repair"
          autoComplete="off"
          autoFocus={finePointer}
          maxLength={NAME_MAX}
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={nameError}
        />
        <FormField label="Colour">
          <ColorSwatches value={color} onPick={setPickedColor} label="Label colour" />
        </FormField>
        <div className="flex min-h-12 items-center justify-between gap-3 rounded-xl bg-surface-hover/60 px-3 py-2">
          <span className="shrink-0 t-meta text-text-muted">Looks like</span>
          <IconChip icon={TagIcon} tone={labelDotClass({ name: trimmed, color })} label={trimmed || 'Label name'} className="min-w-0" />
        </div>
        {createTag.isError && (
          <InlineError message={createTag.error instanceof Error ? createTag.error.message : "Couldn't create that label. Try again."} />
        )}
      </form>
    </Modal>
  );
};
