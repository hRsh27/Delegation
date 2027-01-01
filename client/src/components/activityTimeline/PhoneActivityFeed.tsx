import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { ActivityEntity } from '../../api/activity';
import { PhoneAvatar } from '../../features/tasks/phone/PhoneAvatar';
import { Skeleton } from '../skeleton';
import { activityQueryOptions } from './activityQuery';
import { dayLabel, groupByDay, timeLabel } from './activityWords';
import { phoneSentence } from './phoneSentence';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

const PAGE = 20;

/** Everything that happened, day by day, as plain sentences. */
export const PhoneActivityFeed = ({ entityType, entityId, noun }: { entityType: ActivityEntity; entityId: string; noun: string }) => {
  const [shown, setShown] = useState(PAGE);
  const { data, isPending, isError } = useQuery(activityQueryOptions(entityType, entityId));
  const events = useMemo(() => data?.events ?? [], [data]);
  const groups = useMemo(() => groupByDay(events.slice(0, shown)), [events, shown]);
  const hidden = events.length - shown;

  if (isPending) {
    return (
      <div role="status" aria-label="Loading activity" className={cn(CARD_CLASS, 'flex flex-col gap-4 p-4')}>
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="flex items-center gap-3"><Skeleton className="size-9 rounded-full" /><Skeleton className="h-4 w-48" /></div>)}
      </div>
    );
  }
  if (isError) return <p role="alert" className="px-1 py-4 text-sm text-danger">Could not load the activity. Go back and try again.</p>;
  if (!events.length) return <p className="px-1 py-4 text-sm text-text-muted">Nothing here yet.</p>;

  return (
    <div className="flex flex-col gap-4">
      {groups.map((group) => {
        const { lead, full } = dayLabel(group.date);
        return (
          <section key={group.key} aria-label={full} className="flex flex-col gap-2">
            <h3 className="px-1 text-sm font-semibold text-text-secondary">{lead ?? full}</h3>
            <ol className={cn(CARD_CLASS, 'flex flex-col overflow-clip pl-3')}>
              {group.events.map((event) => {
                const name = event.actor?.name ?? 'System';
                return (
                  <li key={event.id} className="group flex gap-3">
                    <span className="pt-3"><PhoneAvatar name={name} /></span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5 border-b border-border/50 py-3 pr-4 group-last:border-b-0">
                      <p className="text-sm break-words text-text"><span className="font-semibold">{name}</span> {phoneSentence(event, noun)}</p>
                      {event.remark && <p className="text-sm whitespace-pre-wrap break-words text-text-secondary">{event.remark}</p>}
                      <time dateTime={event.at} className="t-meta tabular-nums text-text-muted">{timeLabel(new Date(event.at))}</time>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setShown((n) => n + PAGE)}
          className={cn(CARD_CLASS, 'flex min-h-12 cursor-pointer items-center justify-center text-sm font-display font-semibold text-primary-600 outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300')}
        >
          Show earlier ({hidden})
        </button>
      )}
    </div>
  );
};
