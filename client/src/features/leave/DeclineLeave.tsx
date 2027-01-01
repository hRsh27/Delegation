import type { LeaveEntry } from '../../api/leave';
import { ReasonSheet } from '../../components/reasonSheet';
import { leaveRange } from './leaveDisplay';

const REASONS = ['Too many away that day', 'Busy period', 'Talk to me first'] as const;

interface DeclineLeaveProps {
  entry: LeaveEntry;
  busy: boolean;
  onClose: () => void;
  onConfirm: (note: string) => void;
}

export const DeclineLeave = ({ entry, busy, onClose, onConfirm }: DeclineLeaveProps) => (
  <ReasonSheet
    title="Decline this leave?"
    description={`${entry.userName}, ${leaveRange(entry)}. ${entry.userName.split(' ')[0]} will see the reason.`}
    reasons={REASONS}
    ownLabel="Write your own reason"
    maxLength={191}
    confirmLabel="Decline leave"
    cancelLabel="Go back"
    tone="danger"
    optional
    isSubmitting={busy}
    onCancel={onClose}
    onConfirm={onConfirm}
  />
);
