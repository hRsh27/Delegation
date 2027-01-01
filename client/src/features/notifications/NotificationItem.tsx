import { CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Notification } from '@/api/notifications';
import { SwipeRow } from '../../components/swipeRow/SwipeRow';
import { formatNotificationTime, shortWhen } from './notificationDisplay';
import { NOTIFICATION_BUTTON, NOTIFICATION_ROW } from './notificationRowClass';
import { NotificationTile } from './NotificationTile';
import { UnreadDot } from './UnreadDot';

interface NotificationItemProps {
  notification: Notification;
  now: number;
  onOpen: (n: Notification) => void;
  onRead: (n: Notification) => void;
}

/** One notification. A tap opens what it is about; on a phone a swipe to the right only marks it read. */
export const NotificationItem = ({ notification: n, now, onOpen, onRead }: NotificationItemProps) => (
  <li className={NOTIFICATION_ROW}>
    <SwipeRow solid className="w-full" right={n.isRead ? undefined : { label: 'Read', icon: <CheckCheck size={18} />, tone: 'success', onTrigger: () => onRead(n) }}>
      <button type="button" onClick={() => onOpen(n)} className={NOTIFICATION_BUTTON}>
        <NotificationTile type={n.type} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('t-card font-display break-words', n.isRead ? 'font-medium text-text-secondary' : 'font-semibold text-text')}>{n.title}</span>
          <span className={cn('line-clamp-3 text-sm leading-snug break-words', n.isRead ? 'text-text-muted' : 'text-text-secondary')}>{n.message}</span>
          {n.checklistMissed && <span className="t-meta text-text-muted">This checklist is closed</span>}
        </span>
        <span className="flex shrink-0 flex-col items-end gap-2">
          <time dateTime={n.createdAt} title={formatNotificationTime(n.createdAt)} className="t-meta tabular-nums text-text-muted">{shortWhen(n.createdAt, now)}</time>
          {!n.isRead && <UnreadDot label="Unread" />}
        </span>
      </button>
    </SwipeRow>
  </li>
);
