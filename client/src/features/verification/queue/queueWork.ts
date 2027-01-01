import type { Task } from '../../../api/task';
import type { Ticket } from '../../../api/ticket';
import { hodWaitOf } from '../../../lib/hodLate';
import { filledByText } from '../../checklist/standIn';
import { summarizeChecklists } from '../checklistSummary';
import { UNASSIGNED, isDecidable, type ChecklistRow, type SortKey } from '../verificationModel';
import { taskWaitingSince, ticketWaitingSince } from '../waitingSince';

interface WorkBase {
  id: string;
  title: string;
  /** Who did it. */
  person: string;
  personIds: string[];
  teamIds: string[];
  team: string;
  storeId: string | null;
  since: number;
  problems: number;
  score: number | null;
  /** The team head decides first, so it is kept apart from what is ready. */
  withHead: boolean;
  haystack: string;
}

/** One piece of finished work that waits for a decision, whatever kind it is. */
export type QueueWork = WorkBase & (
  | { kind: 'checklist'; row: ChecklistRow }
  | { kind: 'ticket'; ticket: Ticket }
  | { kind: 'delegation'; task: Task }
);

export type QueueWorkKind = QueueWork['kind'];
export type WorkOf<K extends QueueWorkKind> = Extract<QueueWork, { kind: K }>;

/** The names behind the ids on a ticket or delegation. */
export interface WorkNames {
  team: (id: string | null | undefined) => string;
  person: (id: string | null | undefined) => string | undefined;
  store: (id: string | null | undefined) => string | undefined;
}

interface WorkOptions {
  names: WorkNames;
  /** An admin may also decide what still waits for a team head. */
  overHeads: boolean;
}

const searchable = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' ').toLowerCase();

const NOBODY = 'Not assigned';

export const runWork = (row: ChecklistRow, overHeads: boolean): WorkOf<'checklist'> => {
  const { instance } = row;
  return {
    kind: 'checklist',
    row,
    id: row.id,
    title: instance.title,
    person: filledByText(instance, row.assigneeNames),
    personIds: [...new Set([...instance.assigneeIds, ...(instance.submittedBy ? [instance.submittedBy] : [])])],
    teamIds: row.deptIds,
    team: row.deptName,
    storeId: instance.storeId,
    since: row.waitingSince,
    problems: row.risk.needsLookCount,
    score: row.risk.compliance,
    withHead: !isDecidable(row) || (overHeads && instance.approvalStage === 'HOD'),
    haystack: row.haystack,
  };
};

const unfinished = ({ total, done, missingPhotos }: { total: number; done: number; missingPhotos: number }) => total - done + missingPhotos;

export const ticketWork = (ticket: Ticket, { names, overHeads }: WorkOptions): WorkOf<'ticket'> => {
  const person = names.person(ticket.assigneeId) ?? ticket.assignee?.firstName ?? NOBODY;
  const team = names.team(ticket.departmentId);
  return {
    kind: 'ticket',
    ticket,
    id: ticket.id,
    title: ticket.title,
    person,
    personIds: ticket.assigneeId ? [ticket.assigneeId] : [],
    teamIds: [ticket.departmentId ?? UNASSIGNED],
    team,
    storeId: ticket.storeId ?? null,
    since: ticketWaitingSince(ticket),
    problems: unfinished(summarizeChecklists(ticket.checklists)),
    score: null,
    withHead: overHeads && !!ticket.departmentId && ticket.approvalStage === 'HOD',
    haystack: searchable(ticket.title, person, team, names.store(ticket.storeId)),
  };
};

export const taskWork = (task: Task, { names, overHeads }: WorkOptions): WorkOf<'delegation'> => {
  const person = names.person(task.assigneeId) ?? task.assigneePerson?.firstName ?? NOBODY;
  const team = names.team(task.departmentId);
  return {
    kind: 'delegation',
    task,
    id: task.id,
    title: task.title,
    person,
    personIds: [...(task.assigneeId ? [task.assigneeId] : []), ...(task.additionalAssigneeIds ?? [])],
    teamIds: [task.departmentId ?? UNASSIGNED],
    team,
    storeId: null,
    since: taskWaitingSince(task),
    problems: task.checklistSummary ? unfinished(task.checklistSummary) : 0,
    score: null,
    withHead: overHeads && !!task.departmentId && task.approvalStage === 'HOD',
    haystack: searchable(task.title, person, team),
  };
};

export interface WorkFilters {
  q: string;
  team: string | null;
  store: string | null;
  person: string | null;
  problems: boolean;
  sort: SortKey;
}

const COMPARE: Record<SortKey, (a: QueueWork, b: QueueWork) => number> = {
  oldest: (a, b) => a.since - b.since,
  newest: (a, b) => b.since - a.since,
  score: (a, b) => (a.score ?? 101) - (b.score ?? 101) || a.since - b.since,
};

export const filterWork = <T extends QueueWork>(work: readonly T[], { q, team, store, person, problems, sort }: WorkFilters): T[] => {
  const needle = q.trim().toLowerCase();
  return work
    .filter((w) => (!team || w.teamIds.includes(team))
      && (!store || w.storeId === store)
      && (!person || w.personIds.includes(person))
      && (!problems || w.problems > 0)
      && (!needle || w.haystack.includes(needle)))
    .sort(COMPARE[sort]);
};

export interface WorkGroup<T> {
  key: string;
  title: string;
  work: T[];
}

const KIND_ORDER: readonly QueueWorkKind[] = ['checklist', 'ticket', 'delegation'];

/** One group per team by name, with its checklists first. Inside a kind the order stays as given. */
export const groupByTeam = <T extends QueueWork>(work: readonly T[]): WorkGroup<T>[] => {
  const groups = new Map<string, WorkGroup<T>>();
  for (const w of work) {
    const group = groups.get(w.team) ?? { key: w.team, title: w.team, work: [] };
    groups.set(w.team, group);
    group.work.push(w);
  }
  return [...groups.values()]
    .map((group) => ({ ...group, work: group.work.sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind)) }))
    .sort((a, b) => Number(a.work[0].teamIds.includes(UNASSIGNED)) - Number(b.work[0].teamIds.includes(UNASSIGNED)) || a.title.localeCompare(b.title));
};

export interface HeadWait {
  teamId: string;
  team: string;
  count: number;
  late: number;
  /** "checklist" when it is all one kind, or "item". */
  noun: string;
}

const KIND_NOUN: Record<QueueWorkKind, string> = { checklist: 'checklist', ticket: 'ticket', delegation: 'delegation' };

/** What each team head still has to decide, the one with most late work first. */
export const waitingWithHeads = (work: readonly QueueWork[], now: number): HeadWait[] => {
  const heads = new Map<string, HeadWait>();
  for (const w of work) {
    if (!w.withHead) continue;
    const teamId = w.teamIds[0];
    const noun = KIND_NOUN[w.kind];
    const head = heads.get(teamId) ?? { teamId, team: w.team, count: 0, late: 0, noun };
    heads.set(teamId, {
      ...head,
      count: head.count + 1,
      late: head.late + (hodWaitOf(w.since, now) ? 1 : 0),
      noun: head.noun === noun ? noun : 'item',
    });
  }
  return [...heads.values()].sort((a, b) => b.late - a.late || b.count - a.count);
};

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export const problemsText = (n: number): string => plural(n, 'problem');

export const headWaitText = ({ count, late, noun }: HeadWait): string => (late > 0 ? `${plural(late, noun)} late` : `${plural(count, noun)} waiting`);

/** What to ask before everything is approved at once. Names the one with a problem, so it can be opened first. */
export const approveAllAsk = (work: readonly QueueWork[], noun?: string): { title: string; description: string } => {
  const title = work.length === 1 ? `Approve ${work[0].title}?` : `Approve all ${noun ? plural(work.length, noun) : work.length}?`;
  const bad = work.filter((w) => w.problems > 0);
  if (bad.length === 0) return { title, description: 'None of them has a problem. They are approved right away.' };
  const [{ title: name, person, problems }] = bad;
  return bad.length === 1
    ? { title, description: `${name} from ${person} has ${problemsText(problems)}. You may want to open it first.` }
    : { title, description: `${bad.length} of them have problems, such as ${name} from ${person}. You may want to open them first.` };
};
