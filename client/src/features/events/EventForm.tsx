import { useState } from 'react';
import { Users } from 'lucide-react';
import type { Event, EventType } from '../../api/events';
import { FormChoices, FormDate, FormInfo, FormRows, FormText, FormTime } from '../workPage/form/FormFields';
import { FormWindow } from '../workPage/form/FormWindow';
import { EVENT_KIND } from './eventDisplay';
import { useCreateEventMutation, useUpdateEventMutation } from './hook';

const TYPES = (Object.keys(EVENT_KIND) as EventType[]).map((value) => ({ value, ...EVENT_KIND[value] }));

const timeOf = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

const momentOf = (day: Date | null, time: string): Date | null => {
  if (!day || !time) return null;
  const [hour, minute] = time.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour, minute);
};

interface EventFormProps {
  /** The event being changed. */
  event?: Event;
  onClose: () => void;
}

export const EventForm = ({ event, onClose }: EventFormProps) => {
  const create = useCreateEventMutation();
  const update = useUpdateEventMutation();
  const saved = event && new Date(event.eventDate);

  const [title, setTitle] = useState(event?.title ?? '');
  const [type, setType] = useState<EventType>(event?.type ?? 'ANNOUNCEMENT');
  const [day, setDay] = useState<Date | null>(saved ?? null);
  const [time, setTime] = useState(saved ? timeOf(saved) : '');
  const [details, setDetails] = useState(event?.description ?? '');

  const at = momentOf(day, time);
  const name = title.trim();
  const dirty = event && saved
    ? name !== event.title || type !== event.type || details.trim() !== (event.description ?? '') || day?.toDateString() !== saved.toDateString() || time !== timeOf(saved)
    : !!(name || day || time || details.trim());

  const submit = () => {
    if (!at) return;
    const payload = { title: name, type, eventDate: at.toISOString(), description: details.trim() || undefined };
    const done = { onSuccess: onClose };
    // An empty text clears the old details; left out, the server would keep them.
    if (event) update.mutate({ id: event.id, payload: { ...payload, description: details.trim() } }, done);
    else create.mutate(payload, done);
  };

  return (
    <FormWindow
      title={event ? 'Edit event' : 'New event'}
      description="Everyone sees it in Events and in the calendar."
      submitLabel={event ? 'Save event' : 'Add event'}
      ready={!!name && !!at && dirty}
      saving={create.isPending || update.isPending}
      dirty={dirty}
      onClose={onClose}
      onSubmit={submit}
    >
      <FormText label="Title" value={title} onChange={setTitle} placeholder="What is it?" />
      <FormChoices label="Type" options={TYPES} value={type} onPick={setType} />
      <FormRows>
        <FormDate label="Date" value={day} onChange={setDay} />
        <FormTime label="Time" value={time} onChange={setTime} />
      </FormRows>
      <FormText label="Details" optional multiline value={details} onChange={setDetails} placeholder="What should people know or do?" />
      {name && at && <FormInfo icon={Users}>Everyone sees it here and in the calendar.</FormInfo>}
    </FormWindow>
  );
};
