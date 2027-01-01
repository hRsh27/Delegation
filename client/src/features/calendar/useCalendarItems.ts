import { useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { clockText, dayFromKey, keyFromDay } from '../../lib/dayText';
import { roughSpan } from '../../lib/duration';
import { instanceDeadline } from '../checklist/checklistDisplay';
import { useMyChecklistDueDatesQuery, useMyChecklistInstancesQuery } from '../checklist/hook';
import { isDatedRecurrence } from '../checklist/recurrenceRegistry';
import { EVENT_KIND } from '../events/eventDisplay';
import { useEventsQuery } from '../events/hook';
import { useTasksQuery } from '../tasks/hook';
import { useTicketsBoardQuery } from '../tickets/hook';
import { useTodosQuery } from '../todo/hook';
import type { CalendarItem, CalendarKind } from './calendarDisplay';

interface Person {
  id: string;
  firstName: string;
  lastName?: string | null;
}

/** Everything with a date that this person may see, soonest first. Checklists still to open come only for the days from `from` to `to`. */
export const useCalendarItems = (from: Date, to: Date, now: number) => {
  const { user } = useAuth();
  const seesEverything = user?.role === 'ADMIN' || user?.role === 'PC';

  const tasks = useTasksQuery();
  const tickets = useTicketsBoardQuery();
  const runs = useMyChecklistInstancesQuery({}, { limit: 200 });
  const events = useEventsQuery();
  const todos = useTodosQuery();
  const { data: dueDates } = useMyChecklistDueDatesQuery(keyFromDay(from), keyFromDay(to));

  const items = useMemo<CalendarItem[]>(() => {
    const isMine = (...ids: (string | null | undefined)[]) => seesEverything || ids.includes(user?.id);
    const due = (at: string | number, completed: boolean) => {
      const date = new Date(at);
      const over = now - date.getTime();
      return { date, completed, late: !completed && over > 0 ? `${roughSpan(over)} late` : undefined };
    };
    const work = (kind: string, person?: Person | null) => {
      const name = person && (person.id === user?.id ? 'You' : [person.firstName, person.lastName].filter(Boolean).join(' '));
      return name ? [kind, name] : [kind];
    };
    const opened = new Set(runs.data?.map((run) => `${run.definitionId}:${run.periodKey}`));

    const all: CalendarItem[] = [
      ...(tasks.data ?? []).flatMap((t) => (t.dueDate && isMine(t.userId, t.assigneeId, ...(t.additionalAssigneeIds ?? []))
        ? [{ id: `task-${t.id}`, title: t.title, kind: 'delegation' as const, link: `/tasks?open=${t.id}`, facts: work('Delegation', t.assigneePerson), ...due(t.dueDate, t.status === 'done') }]
        : [])),
      ...(tickets.data ?? []).flatMap((t) => (t.tatDueAt && isMine(t.userId, t.assigneeId)
        ? [{ id: `ticket-${t.id}`, title: t.title, kind: 'ticket' as const, link: `/tickets?open=${t.id}`, facts: work('Ticket', t.assignee), ...due(t.tatDueAt, t.status === 'CLOSED') }]
        : [])),
      ...(runs.data ?? []).map((run) => {
        const deadline = due(instanceDeadline(run), run.verificationStatus === 'APPROVED');
        // A dated checklist belongs to its own day, whenever it has to be handed in.
        const when = isDatedRecurrence(run.recurrence) ? { date: dayFromKey(run.periodStart.slice(0, 10)) } : { time: clockText(deadline.date) };
        return { id: `run-${run.id}`, title: run.title, kind: 'checklist' as const, link: `/checklists/${run.id}`, facts: ['Checklist'], ...deadline, ...when };
      }),
      ...(dueDates ?? []).filter((d) => !opened.has(`${d.definitionId}:${d.dueOn}`)).map((d) => ({
        id: `due-${d.definitionId}-${d.dueOn}`, title: d.name, kind: 'checklist' as const, link: '/checklists', facts: ['Checklist'], date: dayFromKey(d.dueOn), completed: false,
      })),
      // The server sends only this person's own to-dos, to admins too.
      ...(todos.data ?? []).flatMap((t) => (t.dueDate
        ? [{ id: `todo-${t.id}`, title: t.text, kind: 'todo' as const, link: '/todo', facts: ['To-do', 'only you can see it'], ...due(t.dueDate, t.completed) }]
        : [])),
      ...(events.data ?? []).map((e) => {
        const date = new Date(e.eventDate);
        const tab = date.getTime() < now ? 'tab=past&' : '';
        return { id: `event-${e.id}`, title: e.title, kind: 'event' as const, link: `/events?${tab}open=${e.id}`, facts: [EVENT_KIND[e.type].label], date, time: clockText(date), completed: false };
      }),
    ];
    return all.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [tasks.data, tickets.data, runs.data, dueDates, todos.data, events.data, seesEverything, user?.id, now]);

  return {
    items,
    isPending: tasks.isPending || tickets.isPending || runs.isPending || events.isPending || todos.isPending,
    isError: tasks.isError || tickets.isError || runs.isError || events.isError || todos.isError,
  };
};

export const groupByDay = (items: readonly CalendarItem[], hidden: ReadonlySet<CalendarKind>): Map<string, CalendarItem[]> => {
  const days = new Map<string, CalendarItem[]>();
  for (const item of items) {
    if (hidden.has(item.kind)) continue;
    const key = keyFromDay(item.date);
    const list = days.get(key);
    if (list) list.push(item);
    else days.set(key, [item]);
  }
  return days;
};
