import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Modal } from '../../../components';
import { RowGroup } from '../../../components/form';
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
      size="lg"
      title={`What does ${fullName(user)} do?`}
      description="Tap one to save it."
    >
      <RowGroup role="radiogroup" aria-label="Occupation">
        {[null, ...choices].map((name) => (
          <button
            key={name ?? ''}
            type="button"
            role="radio"
            aria-checked={name === current}
            onClick={() => pick(name)}
            className="flex min-h-12 w-full cursor-pointer items-center gap-3 py-2 pr-4 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
          >
            <span className={cn('min-w-0 flex-1 break-words text-base sm:text-sm', name ? 'font-medium text-text' : 'text-text-muted')}>{name ?? 'No occupation'}</span>
            {name === current && <Check size={18} className="shrink-0 text-primary-600 dark:text-primary-300" aria-hidden="true" />}
          </button>
        ))}
      </RowGroup>
    </Modal>
  );
};
