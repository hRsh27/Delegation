import { UserRound, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInitials } from '../../../lib/getInitials';
import type { PhoneStatus } from './phoneTaskDisplay';

interface PhoneAvatarProps {
  name?: string;
  /** Shown when there is no name, such as a hand for work anyone may take. */
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  /** Drawn as a small badge on the corner. */
  status?: PhoneStatus;
}

export const PhoneAvatar = ({ name, icon: Icon = UserRound, size = 'md', status }: PhoneAvatarProps) => (
  <span className="relative block shrink-0" aria-hidden="true">
    <span className={cn('block rounded-full bg-surface', size === 'sm' && 'ring-2 ring-surface')}>
      <span className={cn('flex items-center justify-center rounded-full bg-primary-500/15 font-display font-semibold text-primary-700 dark:bg-primary-500/25 dark:text-primary-200', size === 'sm' ? 'size-7 text-xs' : 'size-10 text-sm')}>
        {name ? getInitials(name).slice(0, size === 'sm' ? 1 : 2) : <Icon className={size === 'sm' ? 'size-4' : 'size-5'} />}
      </span>
    </span>
    {status && (
      <span className={cn('absolute -right-1 -bottom-1 flex size-4.5 items-center justify-center rounded-full text-white ring-2 ring-surface', status.tone)}>
        <status.icon className="size-3" />
      </span>
    )}
  </span>
);
