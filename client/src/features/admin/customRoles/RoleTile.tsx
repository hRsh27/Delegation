import { cn } from '@/lib/utils';
import { ROLE_LOOK } from '../../../components';
import type { Role } from '../../../api/auth';

/** A role's icon on its own colour, at the start of a row in a list of roles. */
export const RoleTile = ({ role }: { role: Role }) => {
  const { icon: Icon, tone } = ROLE_LOOK[role];
  return (
    <span aria-hidden="true" className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg text-white', tone)}>
      <Icon size={16} />
    </span>
  );
};
