import { useState } from 'react';
import { Button, Combobox, Modal } from '../../../components';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneChooseSheet } from '../../tasks/phone/form/PhoneChooseSheet';
import { FormField, FormGroup } from '../../../components/form';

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
      size="lg"
      title={title}
      description={description}
      footer={
        <>
<Button variant="outline" onClick={close} disabled={isPending}>Cancel</Button>
<Button variant="primary" onClick={() => onConfirm(departmentId)} isLoading={isPending} disabled={!departmentId}>{confirmLabel}</Button>
</>
      }
    >
      <FormGroup title={ticketTitle}>
        <FormField label="Send to">
          <Combobox
            label="Which team should handle it?"
            value={departmentId}
            onChange={setDepartmentId}
            options={options}
            placeholder="Search teams..."
            emptyOptionLabel="Choose a team"
          />
        </FormField>
      </FormGroup>
    </Modal>
  );
};
