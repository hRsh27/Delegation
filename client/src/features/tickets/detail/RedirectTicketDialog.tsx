import { useState } from 'react';
import { Button, Combobox, Modal } from '../../../components';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneChooseSheet } from '../../tasks/phone/form/PhoneChooseSheet';
import { FormField } from '../../../components/form';

interface RedirectTicketDialogProps {
  open: boolean;
  ticketTitle: string;
  currentDepartmentId: string | null;
  departments: { id: string; name: string }[];
  isPending: boolean;
  onCancel: () => void;
  onConfirm: (departmentId: string) => void;
  title?: string;
  description?: string;
  confirmLabel?: string;
  /** The words of the phone sheet, which names the team on its button. */
  phone?: { title: string; description: string; verb: string };
}

const PHONE_COPY = { title: 'Which team should handle it?', description: 'Their head decides next, and the person who sent it is told.', verb: 'Send to' };

export const RedirectTicketDialog = ({ open, ticketTitle, currentDepartmentId, departments, isPending, onCancel, onConfirm, title = 'Send to another team', description = 'Wrong team? Pick the right one. Their head decides next, and the person who sent it is told.', confirmLabel = 'Send it', phone = PHONE_COPY }: RedirectTicketDialogProps) => {
  const [departmentId, setDepartmentId] = useState('');
  const options = departments.filter((d) => d.id !== currentDepartmentId).map((d) => ({ value: d.id, label: d.name }));
  const isPhone = useIsPhone();
  const close = () => {
    if (isPending) return;
    setDepartmentId('');
    onCancel();
  };

  if (isPhone) {
    return open && (
      <PhoneChooseSheet
        title={phone.title}
        description={phone.description}
        options={options}
        searchPlaceholder="Search teams"
        confirmLabel={(team) => (team ? `${phone.verb} ${team.label}` : 'Choose a team')}
        isPending={isPending}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    );
  }

  return (
    <Modal
      open={open}
      onClose={close}
      size="md"
      title={title}
      description={description}
      footer={
        <>
<Button variant="outline" onClick={close} disabled={isPending}>Cancel</Button>
<Button variant="primary" onClick={() => onConfirm(departmentId)} isLoading={isPending} disabled={!departmentId}>{confirmLabel}</Button>
</>
      }
    >
      <div className="flex flex-col gap-3">
        <p className="rounded-lg border border-border/60 bg-surface-hover/50 px-3 py-2 t-card font-display font-semibold text-text line-clamp-2 break-words">{ticketTitle}</p>
        <FormField label="Which team should handle it?">
          <Combobox
            value={departmentId}
            onChange={setDepartmentId}
            options={options}
            placeholder="Search teams..."
            emptyOptionLabel="Choose a team"
            className="w-full"
          />
        </FormField>
      </div>
    </Modal>
  );
};
