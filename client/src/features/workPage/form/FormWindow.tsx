import { useId, useState, type FormEvent, type ReactNode } from 'react';
import { Button, Modal, useConfirm } from '../../../components';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhonePage } from '../../tasks/phone/PhonePage';

interface FormWindowProps {
  title: string;
  /** Read out, and shown on a wide screen only when `showDescription` is set. */
  description: string;
  showDescription?: boolean;
  submitLabel: string;
  ready: boolean;
  saving: boolean;
  dirty: boolean;
  /** One line over the phone's button, such as what will be sent and to whom. */
  summary?: ReactNode;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}

/** A form as a full page on a phone and a popup on wider screens. Fill it with the `Form*` fields, which change their look the same way. */
export const FormWindow = ({ title, description, showDescription = false, submitLabel, ready, saving, dirty, summary, onClose, onSubmit, children }: FormWindowProps) => {
  const formId = useId();
  const isPhone = useIsPhone();
  const confirm = useConfirm();
  const [typing, setTyping] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready && !saving) onSubmit();
  };

  if (!isPhone) {
    return (
      <Modal
        open
        onClose={onClose}
        title={title}
        description={showDescription ? description : undefined}
        draggable
        dirty={dirty && !saving}
        headerClassName="border-b-0"
        footerClassName="border-t-0"
        footer={(
          <>
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
            <Button type="submit" form={formId} disabled={!ready} isLoading={saving}>{submitLabel}</Button>
          </>
        )}
      >
        <form id={formId} noValidate onSubmit={submit} className="flex flex-col gap-4">{children}</form>
      </Modal>
    );
  }

  const leave = async () => {
    if (saving) return;
    const ok = !dirty || await confirm({ title: 'Discard changes?', description: 'What you entered here will be lost.', confirmLabel: 'Discard', cancelLabel: 'Keep editing', variant: 'danger', plain: true });
    if (ok) onClose();
  };

  return (
    <PhonePage
      title={title}
      description={description}
      leave="close"
      onLeave={() => void leave()}
      typing={typing}
      onTyping={setTyping}
      footer={(
        <div className="flex w-full flex-col gap-2">
          {summary && <p className="t-meta text-text-muted">{summary}</p>}
          <Button type="submit" form={formId} size="lg" className="w-full font-display" disabled={!ready} isLoading={saving}>{submitLabel}</Button>
        </div>
      )}
    >
      <form id={formId} noValidate aria-busy={saving} onSubmit={submit} className="flex flex-col gap-3">{children}</form>
    </PhonePage>
  );
};
