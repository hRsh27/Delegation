import { Crown, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ROLE_LOOK } from '../../../components/roleChip/roleLook';
import { WORK_PILL_TONE } from '../../../components/workCard/workPillTone';
import type { Role } from '../../../api/auth';

const PILL = 'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full pl-1 pr-3 t-meta font-display font-bold whitespace-nowrap';
const DOT = 'flex size-5 shrink-0 items-center justify-center rounded-full text-white';

/** Role badge: the Tickets and Delegation pill with the role's own icon on a solid dot. */
export const RolePill = ({ role, label }: { role: Role; label: string }) => {
  const { icon: Icon, tone } = ROLE_LOOK[role];
  return (
    <span className={cn(PILL, WORK_PILL_TONE.active)}>
      <span className={cn(DOT, tone)} aria-hidden><Icon className="size-3" strokeWidth={2.5} /></span>
      {label}
    </span>
  );
};

/** Gold crown badge. Phones show the crown alone so the badge row stays on one line. */
export const DepartmentHeadChip = () => (
  <span title="Department head" className={cn(PILL, WORK_PILL_TONE.review, 'max-sm:justify-center max-sm:size-7 max-sm:p-0')}>
    <span className={cn(DOT, 'bg-gold-deep dark:bg-gold')} aria-hidden><Crown className="size-3" strokeWidth={2.5} /></span>
    <span className="max-sm:sr-only">Department head</span>
  </span>
);

/** Department or store as an icon and a name, no pill, so it reads as a detail rather than another badge. */
export const PlaceTag = ({ icon: Icon, label, missing = false }: { icon: LucideIcon; label: string; missing?: boolean }) => (
  <span className={cn('inline-flex min-w-0 max-w-full items-center gap-1.5 t-meta font-display font-semibold', missing ? 'text-text-light' : 'text-text-secondary')}>
    <Icon className={cn('size-3.5 shrink-0', missing ? 'text-text-light' : 'text-primary-600 dark:text-primary-400')} aria-hidden />
    <span className="min-w-0 truncate">{label}</span>
  </span>
);
