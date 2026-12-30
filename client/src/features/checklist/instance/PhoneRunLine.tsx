import { cn } from '@/lib/utils';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import type { InstanceView } from '../checklistDisplay';
import { phoneCadence, phoneWhen } from './phoneTile';

interface PhoneRunLineProps {
  instance: ChecklistInstance;
  view: InstanceView;
  /** Where and whose it is. */
  facts: readonly (string | null | undefined)[];
  /** On for people who check when it was sent. */
  showsSent: boolean;
}

/** The one line under a checklist's name on a phone: where, whose and the date that matters now. */
export const PhoneRunLine = ({ instance, view, facts, showsSent }: PhoneRunLineProps) => {
  const said = [...facts, phoneCadence(instance)].filter(Boolean).join(' · ');
  const when = phoneWhen(instance, view, showsSent);
  return (
    <span className="line-clamp-2 t-meta font-medium text-text-muted sm:hidden">
      {said && `${said} · `}
      <span className={cn('tabular-nums', when.late ? 'font-semibold text-danger' : 'text-text-secondary')}>{when.text}</span>
    </span>
  );
};
