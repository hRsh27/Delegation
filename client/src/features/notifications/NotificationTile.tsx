import { cn } from '@/lib/utils';
import { notificationLook } from './notificationDisplay';

/** What a notification is about, in that kind's colour, with what happened marked on its corner. */
export const NotificationTile = ({ type }: { type: string }) => {
  const { icon: Icon, tile, badge, kindLabel } = notificationLook(type);
  const Badge = badge?.icon;
  return (
    <span className={cn('relative flex size-11 shrink-0 items-center justify-center rounded-xl', tile)}>
      <Icon size={20} aria-hidden="true" />
      <span className="sr-only">{kindLabel}: </span>
      {Badge && (
        <span aria-hidden="true" className={cn('absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full text-white ring-2 ring-surface', badge.tone)}>
          <Badge size={12} strokeWidth={2.75} />
        </span>
      )}
    </span>
  );
};
