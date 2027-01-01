import { useMemo, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import { useSearchParams } from 'react-router';
import type { Event } from '../../api/events';
import { Button, Fab, InlineError, TabSlide, useConfirm } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { useSharedNow } from '../../lib/useSharedNow';
import { PhoneCountPills } from '../tasks/phone/PhoneCountPills';
import { PhoneEmpty } from '../tasks/phone/PhoneEmpty';
import { PhoneListSection, PhoneListSkeleton } from '../tasks/phone/PhoneListRow';
import { useOpenRecord } from '../workPage/useOpenRecord';
import { SplitView, WorkPage } from '../workPage/WorkPage';
import { WorkToolbar } from '../workPage/WorkToolbar';
import { EventDetail } from './EventDetail';
import { EventForm } from './EventForm';
import { EventRow } from './EventRow';
import { EVENT_TABS, EVENT_TYPE_PILLS, groupComing, groupPast, type EventTab, type EventTypeFilter } from './eventDisplay';
import { useDeleteEventMutation, useEventsQuery } from './hook';

const NO_EVENTS: Event[] = [];

export const EventList = () => {
  const { user } = useAuth();
  const canManage = user?.role === 'ADMIN' || user?.role === 'PC';
  const confirm = useConfirm();
  const now = useSharedNow();

  const [params, setParams] = useSearchParams();
  const tab: EventTab = params.get('tab') === 'past' ? 'past' : 'coming';
  const [type, setType] = useState<EventTypeFilter>('ALL');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<Event | 'new' | null>(null);

  const { data = NO_EVENTS, isPending, isError, refetch } = useEventsQuery();
  const { mutate: deleteEvent } = useDeleteEventMutation();

  const { groups, counts, hasAny } = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const group = tab === 'past' ? groupPast : groupComing;
    const found = needle ? data.filter((e) => `${e.title} ${e.description ?? ''}`.toLowerCase().includes(needle)) : data;
    const shown = group(found, now);
    const tally: Record<EventTypeFilter, number> = { ALL: 0, DEADLINE: 0, ANNOUNCEMENT: 0, BROADCAST: 0 };
    for (const event of shown.flatMap((g) => g.events)) {
      tally.ALL += 1;
      tally[event.type] += 1;
    }
    return {
      groups: type === 'ALL' ? shown : shown.map((g) => ({ ...g, events: g.events.filter((e) => e.type === type) })).filter((g) => g.events.length > 0),
      counts: tally,
      hasAny: group(data, now).length > 0,
    };
  }, [data, now, search, tab, type]);

  const { record, selectedId, open, close } = useOpenRecord(groups.flatMap((g) => g.events), params.get('open'));

  const switchTab = (next: EventTab) => {
    close();
    setType('ALL');
    setParams(next === 'past' ? { tab: next } : {}, { replace: true });
  };

  const clearFilters = () => {
    setType('ALL');
    setSearch('');
  };

  const askDelete = async (event: Event) => {
    const ok = await confirm({
      title: 'Delete this event?',
      description: `${event.title} goes away from the calendar for everyone. This cannot be undone.`,
      confirmLabel: 'Delete',
      cancelLabel: 'Keep it',
      variant: 'danger',
      plain: true,
    });
    if (ok) deleteEvent(event.id, { onSuccess: close });
  };

  const isReady = !isPending && !isError;
  const addNew = () => setForm('new');

  return (
    <WorkPage title="Events">
      <WorkToolbar
        scope={{ value: tab, onChange: switchTab, tabs: EVENT_TABS }}
        search={{ value: search, onChange: setSearch, label: 'Search events by title or details', placeholder: 'Search events' }}
        primary={canManage ? { label: 'New event', onClick: addNew } : undefined}
      />

      <SplitView
        side={record && (
          <EventDetail
            key={record.id}
            event={record}
            now={now}
            onEdit={canManage ? () => setForm(record) : undefined}
            onDelete={canManage ? () => void askDelete(record) : undefined}
            onLeave={close}
          />
        )}
      >
        {isReady && hasAny && <PhoneCountPills fit label="Show events" items={EVENT_TYPE_PILLS} counts={counts} countsReady active={type} onPick={setType} />}
        {isPending && <PhoneListSkeleton label="Loading events" />}
        {isError && <InlineError message="We couldn't load the events. Check your connection and try again." onRetry={() => void refetch()} />}
        {isReady && !hasAny && (
          tab === 'past'
            ? <PhoneEmpty icon={Check} title="Nothing here yet" text="Events move here once their time has passed." />
            : <PhoneEmpty icon={Check} tone="done" title="Nothing coming up" text="Notices and deadlines for everyone will show here." />
        )}
        {isReady && hasAny && groups.length === 0 && (
          <PhoneEmpty icon={Search} title="No event matches" text="Try another word or type.">
            <Button variant="outline" onClick={clearFilters} className="mt-3 font-display">Clear search and filters</Button>
          </PhoneEmpty>
        )}

        <TabSlide at={EVENT_TABS.findIndex((t) => t.value === tab)} className="flex flex-col gap-4">
          {groups.map(({ title, events }) => (
            <PhoneListSection key={title} title={title} count={events.length}>
              {events.map((event) => (
                <EventRow key={event.id} event={event} timeOnly={title === 'Today'} selected={event.id === selectedId} onOpen={open} />
              ))}
            </PhoneListSection>
          ))}
        </TabSlide>
      </SplitView>

      {canManage && <Fab actions={[{ key: 'new', label: 'New event', icon: Plus, onClick: addNew }]} />}
      {form && <EventForm event={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}
    </WorkPage>
  );
};
