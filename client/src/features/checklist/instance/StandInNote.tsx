import { UserCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ChecklistInstance } from '../../../api/checklistInstances';
import { standInLabel, standInOf } from '../standIn';

/** Says in purple that someone else filled this for the person it was given to, and why. Their score is not touched by it. */
export const StandInNote = ({ instance, own = false, className }: { instance: ChecklistInstance; own?: boolean; className?: string }) => {
  const standIn = standInOf(instance);
  if (!standIn) return null;
  return (
    <p className={cn('flex min-w-0 items-start gap-1.5 t-meta font-display font-semibold text-vivid-purple-text', className)}>
      <UserCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">
        {standInLabel(standIn)}
        <span className="font-medium text-text-secondary">{standIn.reason && ` · ${standIn.reason}`}{own && standIn.all && '. You do not need to fill it.'}</span>
      </span>
    </p>
  );
};
