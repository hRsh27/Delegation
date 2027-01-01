import { useMemo, useState, type ReactNode } from 'react';
import { BellRing, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import type { Notification } from '@/api/notifications';
import { Button, InlineError, SlidingTabs, TabSlide } from '../../components';
import { haptic } from '../../lib/haptics';
import { useNow } from '../../lib/useNow';
import { AlarmStack } from '../checklist/instance/AlarmStack';
import { useMyAlarms } from '../checklist/instance/useAlarms';
import { PhoneEmpty } from '../tasks/phone/PhoneEmpty';
import { PhoneListSection, PhoneListSkeleton } from '../tasks/phone/PhoneListRow';
import { AlertsOffCard } from './AlertsOffCard';
import { useMarkNotificationReadMutation, useNotificationPages, useUnreadCountQuery } from './hooks';
import { NotificationCluster } from './NotificationCluster';
import { clusterNotifications, groupNotifications, KIND_FILTERS, matchesKind, notificationPath, type KindFilter } from './notificationDisplay';
import { NotificationItem } from './NotificationItem';

interface NotificationFeedProps {
  /** Runs when a tap leads to another page, such as closing the list. */
  onLeave?: () => void;
  /** The floating list: no kinds to pick and no older pages, because "See all" leads to those. */
  short?: boolean;
  /** The alarms sit beside the list on a wide screen. */
  alarmsBeside?: boolean;
  /** Sits at the end of the line with All and Unread. */
  action?: ReactNode;
}

const PILL =
  'flex min-h-9 shrink-0 cursor-pointer items-center rounded-full px-3.5 t-meta font-display font-semibold outline-none transition-[background-color,color,scale] duration-150 ease-out active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/50 pointer-coarse:min-h-11 max-[379px]:px-2.5 [-webkit-tap-highlight-color:transparent]';

const KindPills = ({ value, onChange }: { value: KindFilter; onChange: (next: KindFilter) => void }) => (
  <div role="group" aria-label="Filter by kind" className="-mx-3 flex gap-1.5 overflow-x-auto px-3 no-scrollbar sm:mx-0 sm:gap-2 sm:px-0">
    {KIND_FILTERS.map(({ key, label }) => (
      <button
        key={key}
        type="button"
        aria-pressed={key === value}
        onClick={() => { haptic('tap'); onChange(key); }}
        className={cn(PILL, key === value ? 'bg-primary-600 text-white' : 'bg-surface text-text hover:bg-surface-hover')}
      >
        {label}
      </button>
    ))}
  </div>
);

/** Every notification by day, with the alarm that rings now on top. The bell and the full page show the same one. */
export const NotificationFeed = ({ onLeave, short = false, alarmsBeside = false, action }: NotificationFeedProps) => {
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [kind, setKind] = useState<KindFilter>('all');
  const navigate = useNavigate();
  const now = useNow(30_000);
  const { ringing } = useMyAlarms(now);
  const pages = useNotificationPages(unreadOnly);
  const { data: unreadCount = 0 } = useUnreadCountQuery();
  const markRead = useMarkNotificationReadMutation();

  const shown = useMemo(
    () => (pages.data?.pages.flat() ?? []).filter((n) => matchesKind(n.type, kind) && !(unreadOnly && n.isRead)),
    [pages.data, kind, unreadOnly],
  );

  const open = (n: Notification) => {
    if (!n.isRead) markRead.mutate(n.id);
    const path = notificationPath(n);
    if (!path) return;
    onLeave?.();
    navigate(path, { viewTransition: !onLeave });
  };
  const read = (items: Notification[]) => {
    haptic('tap');
    items.forEach((n) => markRead.mutate(n.id));
  };

  const failed = pages.isError && !pages.data;
  const isEmpty = !pages.isPending && !failed && shown.length === 0 && (short || !pages.hasNextPage);

  return (
    <>
      <div className="flex items-center gap-2">
        <SlidingTabs
          label="Show notifications"
          value={unreadOnly ? 'unread' : 'all'}
          onChange={(next) => setUnreadOnly(next === 'unread')}
          fill={short ? true : 'phone'}
          pressed
          options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread', badge: unreadCount, badgeTone: 'danger' }]}
        />
        {action && <div className="ml-auto shrink-0">{action}</div>}
      </div>
      {!short && <KindPills value={kind} onChange={setKind} />}

      {ringing.length > 0 && <AlarmStack alarms={ringing} now={now} compact onOpen={onLeave} className={alarmsBeside ? 'xl:hidden' : undefined} />}
      <AlertsOffCard />

      <TabSlide at={unreadOnly ? 1 : 0} className="flex flex-col gap-4 empty:hidden">
        {pages.isPending && <PhoneListSkeleton label="Loading notifications" />}
        {failed && <InlineError message="Couldn't load notifications." onRetry={() => void pages.refetch()} />}
        {isEmpty && (unreadOnly
          ? <PhoneEmpty icon={CheckCheck} title="Nothing unread" text="Tap All to see earlier ones." />
          : <PhoneEmpty icon={BellRing} title="No notifications" text="You hear about your delegations, tickets and checklists here." />)}
        {groupNotifications(shown).map((group) => (
          <PhoneListSection key={group.label} title={group.label}>
            {clusterNotifications(group.items).map((entry) => (entry.kind === 'single'
              ? <NotificationItem key={entry.item.id} notification={entry.item} now={now} onOpen={open} onRead={(n) => read([n])} />
              : <NotificationCluster key={entry.type} items={entry.items} now={now} onOpen={open} onReadAll={read} />))}
          </PhoneListSection>
        ))}
      </TabSlide>

      {pages.isError && pages.data && <InlineError message="Couldn't load more." onRetry={() => void pages.fetchNextPage()} />}
      {!short && pages.hasNextPage && (
        <Button variant="outline" onClick={() => void pages.fetchNextPage()} isLoading={pages.isFetchingNextPage} className="self-center bg-surface pointer-coarse:h-11">
          {shown.length === 0 ? 'Look further back' : 'Show older'}
        </Button>
      )}
    </>
  );
};
