import { useState } from 'react';
import { Button, Modal } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { AssigneeField } from '../../assignees/AssigneeField';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { PhoneChooseSheet } from '../../tasks/phone/form/PhoneChooseSheet';
import { usePeopleOptions } from '../phone/usePeopleOptions';
import { useAssignableUsersQuery } from '../hook';
import type { Ticket } from '../../../api/ticket';

interface GiveTicketDialogProps {
  open: boolean;
  ticket: Ticket;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: (assigneeId: string) => void;
}

/** Picks the one person an unclaimed ticket goes to. They are told at once and claim it to start their clock. */
export const GiveTicketDialog = ({ open, ticket, isPending, onCancel, onConfirm }: GiveTicketDialogProps) => {
  const isPhone = useIsPhone();
  const [pickedId, setPickedId] = useState('');
  const { data: people, isLoading } = useAssignableUsersQuery(ticket.departmentId ?? undefined, undefined, undefined, open);
  const choices = people?.filter((p) => p.id !== ticket.assigneeId);

  const options = usePeopleOptions(choices);

  const close = () => {
    if (!isPending) onCancel();
  };
  const confirm = () => {
    if (!pickedId) return;
    haptic('tap');
    onConfirm(pickedId);
  };

  if (isPhone) {
    return open && (
      <PhoneChooseSheet
        title="Who should do it?"
        description="They get an alert. Their time starts when they claim it."
        options={options}
        searchPlaceholder="Search people"
        emptyText="Nobody else is in this team yet"
        isLoading={isLoading}
        confirmLabel={(person) => (person ? `Give to ${choices?.find((p) => p.id === person.value)?.firstName ?? person.label}` : 'Choose a person')}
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
      title={ticket.assigneeId ? 'Give it to someone else' : 'Give it to someone'}
      description="They get an alert straight away. Their clock starts when they claim it."
      footer={
        <>
<Button variant="outline" onClick={close} disabled={isPending}>Cancel</Button>
<Button onClick={confirm} isLoading={isPending} disabled={!pickedId}>
            Give ticket
          </Button>
</>
      }
    >
      <div className="flex flex-col gap-4">
        <p className="rounded-lg border border-border/60 bg-surface-hover/50 px-3 py-2 t-card font-display font-semibold text-text line-clamp-2 break-words">{ticket.title}</p>
        <AssigneeField
          single
          hideLabel
          selectedIds={pickedId ? [pickedId] : []}
          onChange={(ids) => setPickedId(ids[0] ?? '')}
          users={choices}
          isLoading={isLoading}
          emptyText="Nobody else is in this team yet."
        />
      </div>
    </Modal>
  );
};
