import { useId, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Notification } from '@/api/notifications';
import { Collapse } from '../../components/collapse';
import { clusterLine, clusterTitle, formatNotificationTime, shortWhen, subjectOf } from './notificationDisplay';
import { NOTIFICATION_BUTTON, NOTIFICATION_ROW } from './notificationRowClass';
import { NotificationTile } from './NotificationTile';
import { UnreadDot } from './UnreadDot';

interface NotificationClusterProps {
  items: Notification[];
  now: number;
  onOpen: (n: Notification) => void;
  onReadAll: (items: Notification[]) => void;
}

const INNER_ROW =
  'flex min-h-13 w-full cursor-pointer items-center gap-3 py-2 pr-3 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover pointer-fine:hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40';

/** Three or more of the same kind in one day, folded into one row. */
export const NotificationCluster = ({ items, now, onOpen, onReadAll }: NotificationClusterProps) => {
  const [open, setOpen] = useState(false);
  const listId = useId();
  const first = items[0]!;
  const unread = items.filter((n) => !n.isRead);
  const title = clusterTitle(items);

  return (
    <li className={cn(NOTIFICATION_ROW, 'flex-col items-stretch')}>
      <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open} aria-controls={listId} className={NOTIFICATION_BUTTON}>
        <NotificationTile type={first.type} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn('t-card font-display break-words', unread.length ? 'font-semibold text-text' : 'font-medium text-text-secondary')}>
            {title ?? <>{first.title} <span className="font-medium tabular-nums text-text-light">{items.length}</span></>}
          </span>
          <span className={cn('line-clamp-2 text-sm leading-snug break-words', unread.length ? 'text-text-secondary' : 'text-text-muted')}>{open ? 'Pick one to open it' : clusterLine(items)}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <time dateTime={first.createdAt} title={formatNotificationTime(first.createdAt)} className="t-meta tabular-nums text-text-muted">{shortWhen(first.createdAt, now)}</time>
          <span className="flex items-center gap-2">
            <ChevronDown size={16} aria-hidden="true" className={cn('text-text-light transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-180')} />
            {unread.length > 0 && <UnreadDot label={`${unread.length} unread`} />}
          </span>
        </span>
      </button>

      <Collapse lazy open={open} id={listId}>
        <ul className="ml-17 divide-y divide-border/50 border-t border-border/50">
          {items.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => onOpen(n)} className={INNER_ROW}>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className={cn('line-clamp-2 text-sm break-words', n.isRead ? 'text-text-secondary' : 'font-semibold text-text')}>{subjectOf(n)}</span>
                  <span className="t-meta text-text-muted">{formatNotificationTime(n.createdAt)}</span>
                </span>
                <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />
              </button>
            </li>
          ))}
          {unread.length > 0 && (
            <li>
              <button type="button" onClick={() => onReadAll(unread)} className={cn(INNER_ROW, 'min-h-11 text-sm font-semibold text-primary-700 dark:text-primary-300')}>
                {unread.length === 1 ? 'Mark it as read' : `Mark these ${unread.length} as read`}
              </button>
            </li>
          )}
        </ul>
      </Collapse>
    </li>
  );
};
