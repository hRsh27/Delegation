import { useState } from 'react';
import { Building2, CheckCheck, Copy, FileQuestion } from 'lucide-react';
import { Button, Modal, ToggleChip } from '../../../components';
import { ReasonSheet } from '../../../components/reasonSheet';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { FormField, FormGroup } from '../../../components/form';
import { haptic } from '../../../lib/haptics';

/** The server refuses a shorter reason. */
const MIN_REASON = 5;
const MAX_REASON = 1000;
const QUICK_REASONS = [
  { label: 'Not our department', icon: Building2 },
  { label: 'Already done', icon: CheckCheck },
  { label: 'Not enough detail', icon: FileQuestion },
  { label: 'Duplicate ticket', icon: Copy },
];

interface DeclineTicketDialogProps {
  noun?: string;
  open: boolean;
  ticketTitle: string;
  isPending: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export const DeclineTicketDialog = ({ noun = 'ticket', open, ticketTitle, isPending, onCancel, onConfirm }: DeclineTicketDialogProps) => {
  const isPhone = useIsPhone();
  const [reason, setReason] = useState('');
  const quickReasons = QUICK_REASONS.map((r) => (r.label === 'Duplicate ticket' ? { ...r, label: `Duplicate ${noun}` } : r));
  const trimmed = reason.trim();
  const close = () => {
    if (isPending) return;
    setReason('');
    onCancel();
  };

  if (isPhone) {
    return open && (
      <ReasonSheet
        title="Why decline it?"
        description="It goes back to the person who sent it. No score is affected."
        reasons={quickReasons.map((r) => r.label)}
        placeholder="For example: this is for the IT team, please raise it with them."
        confirmLabel={`Decline ${noun}`}
        tone="danger"
        minLength={MIN_REASON}
        isSubmitting={isPending}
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
      title={`Decline this ${noun}`}
      description="It closes and goes back to the person who sent it with your reason. It does not count in anyone's score."
      footer={
        <>
<Button variant="outline" onClick={close} disabled={isPending}>Cancel</Button>
<Button variant="danger" onClick={() => { haptic('warning'); onConfirm(trimmed); }} isLoading={isPending} disabled={trimmed.length < MIN_REASON}>
            {`Decline ${noun}`}
          </Button>
</>
      }
    >
      <FormGroup title={ticketTitle} note={trimmed.length < MIN_REASON ? `At least ${MIN_REASON} characters.` : `${trimmed.length} of ${MAX_REASON}`}>
        <FormField stack htmlFor="decline-reason" label="Why are you declining it?">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick reasons">
            {quickReasons.map(({ label, icon: Icon }) => (
              <ToggleChip key={label} tone="danger" on={trimmed === label} onClick={() => setReason(label)}>
                <Icon className="size-4" aria-hidden="true" />
                {label}
              </ToggleChip>
            ))}
          </div>
          <textarea
            id="decline-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={MAX_REASON}
            placeholder="For example: this is for the IT team, please raise it with them."
            className="field-box resize-none"
          />
        </FormField>
      </FormGroup>
    </Modal>
  );
};
