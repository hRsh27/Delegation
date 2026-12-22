import { Check, ChevronRight } from 'lucide-react';
import { SwipeRow } from '../../components/swipeRow/SwipeRow';
import { cn } from '@/lib/utils';
import type { Notification } from '@/api/notifications';
import { notificationLook, notificationPath, formatNotificationTime, formatRelativeShort } from './notificationDisplay';

interface NotificationItemProps {
  notification: Notification;
  onOpen: (n: Notification) => void;
  onSwipeRead: (n: Notification) => void;
  roomy?: boolean;
}

export const NotificationItem = ({ notification: n, onOpen, onSwipeRead, roomy = false }: NotificationItemProps) => {
  const look = notificationLook(n.type);
  const Icon = look.icon;
  const canOpen = notificationPath(n) !== null;

  return (
    <li className="relative overflow-hidden rounded-xl">
      <SwipeRow
        className="rounded-xl"
        left={n.isRead ? undefined : { label: 'Mark read', icon: <Check size={16} />, tone: 'success', onTrigger: () => onSwipeRead(n) }}
      >
        <div className="relative bg-surface rounded-xl">
          <button
            onClick={() => onOpen(n)}
            className={cn(
              'w-full flex items-start gap-3 p-3 rounded-xl border text-left transition-colors duration-150 ease-out cursor-pointer touch-manipulation outline-none active:bg-surface-hover/60',
              'focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-fine:hover:border-border-hover',
              // Unread is told by the bold title and the dot, so a page of new items does not turn one grey slab.
              n.isRead ? 'border-border/50' : 'border-primary-500/25',
            )}
          >
            <span className={cn('flex items-center justify-center size-9 rounded-xl shrink-0', look.tile)}>
              <Icon size={16} aria-hidden />
            </span>

            <div className="flex-1 min-w-0 flex flex-col gap-0.5">
              <div className="flex items-start justify-between gap-2">
                <p className={cn('t-card font-display break-words', n.isRead ? 'font-medium text-text-secondary' : 'font-semibold text-text')}>
                  {n.title}
                </p>
                {!n.isRead && <span className="mt-1.5 size-2 rounded-full bg-primary-500 shrink-0" aria-label="Unread" />}
              </div>
              <p className={cn('text-sm leading-snug break-words', roomy ? 'line-clamp-3' : 'line-clamp-2', n.isRead ? 'text-text-muted' : 'text-text-secondary')}>
                {n.message}
              </p>
              <div className="flex items-center gap-1.5 pt-1 t-meta font-display text-text-muted">
                <span className="font-semibold text-text-muted">{look.kindLabel}</span>
                <span aria-hidden>·</span>
                <time dateTime={n.createdAt} title={formatNotificationTime(n.createdAt)}>{formatRelativeShort(n.createdAt)}</time>
                {n.checklistMissed && (
                  <>
                    <span aria-hidden>·</span>
                    <span>Closed</span>
                  </>
                )}
                {canOpen && <ChevronRight size={16} className="ml-auto shrink-0 text-text-light" aria-hidden />}
              </div>
            </div>
          </button>
        </div>
      </SwipeRow>
    </li>
  );
};
