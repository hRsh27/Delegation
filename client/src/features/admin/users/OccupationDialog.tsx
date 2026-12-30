import { BriefcaseBusiness } from 'lucide-react';
import { Modal, ToggleChip } from '../../../components';
import type { AdminUser } from '../../../api/admin';
import { useOccupationNames } from '../department/useOccupationNames';
import { fullName } from './userDisplay';

interface OccupationDialogProps {
  user: AdminUser;
  choices: readonly string[];
  onPick: (name: string | null) => void;
  onClose: () => void;
}

/** Sets what one person does with a single tap, without opening their whole form. */
export const OccupationDialog = ({ user, choices, onPick, onClose }: OccupationDialogProps) => {
  const current = useOccupationNames().get(user.occupationId ?? '') ?? null;
  const pick = (name: string | null) => {
    if (name !== current) onPick(name);
    onClose();
  };
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      icon={<BriefcaseBusiness className="size-5" />}
      title={`What does ${fullName(user)} do?`}
      description="Tap one to save it."
    >
      <div role="group" aria-label="Occupation" className="flex flex-wrap gap-2">
        {choices.map((name) => <ToggleChip key={name} on={name === current} onClick={() => pick(name)}>{name}</ToggleChip>)}
        <ToggleChip on={current === null} onClick={() => pick(null)}>No occupation</ToggleChip>
      </div>
    </Modal>
  );
};
