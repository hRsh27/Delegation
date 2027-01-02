import { hodWaitOf } from '../../../lib/hodLate';
import { dayTitle } from '../checklistSections';
import { waitingWithHeads, type QueueWork, type WorkOf } from '../queue/queueWork';
import type { RunWork } from '../review/checklistGroups';
import { DAY_MS, type SortKey } from '../verificationModel';

export type HandIn = WorkOf<'ticket'> | WorkOf<'delegation'>;

export const isRun = (work: QueueWork): work is RunWork => work.kind === 'checklist';
export const isHandIn = (work: QueueWork): work is HandIn => work.kind !== 'checklist';

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? '' : 's'}`;

export const isOverDay = ({ since }: Pick<QueueWork, 'since'>, now: number): boolean => now - since > DAY_MS;

export interface RunSection {
  key: string;
  title: string;
  runs: RunWork[];
}

/** The waiting checklists under their day, or under their team by name. Inside a section very critical work comes first, and the rest stays as given. */
export const runSections = (runs: readonly RunWork[], by: 'day' | 'team', sort: SortKey, today: string): RunSection[] => {
  const sections = new Map<string, RunSection>();
  for (const run of runs) {
    const key = by === 'day' ? run.row.dayKey : run.team;
    const section = sections.get(key) ?? { key, title: by === 'day' ? dayTitle(key, today) : key, runs: [] };
    sections.set(key, section);
    section.runs.push(run);
  }
  for (const section of sections.values()) section.runs.sort((a, b) => Number(!!b.row.instance.isVeryCritical) - Number(!!a.row.instance.isVeryCritical));
  const newestFirst = by === 'day' && sort === 'newest';
  return [...sections.values()].sort((a, b) => (newestFirst ? b.key.localeCompare(a.key) : a.key.localeCompare(b.key)));
};

export interface TeamBox {
  teamId: string;
  team: string;
  tickets: WorkOf<'ticket'>[];
  delegations: WorkOf<'delegation'>[];
  oldest: number;
}

/** The finished tickets and delegations of each team, by name. */
export const teamBoxes = (work: readonly HandIn[]): TeamBox[] => {
  const boxes = new Map<string, TeamBox>();
  for (const w of work) {
    const teamId = w.teamIds[0];
    const box = boxes.get(teamId) ?? { teamId, team: w.team, tickets: [], delegations: [], oldest: w.since };
    boxes.set(teamId, box);
    box.oldest = Math.min(box.oldest, w.since);
    if (w.kind === 'ticket') box.tickets.push(w);
    else box.delegations.push(w);
  }
  return [...boxes.values()].sort((a, b) => a.team.localeCompare(b.team));
};

/** "1 ticket, 2 delegations" */
export const boxText = ({ tickets, delegations }: Pick<TeamBox, 'tickets' | 'delegations'>): string =>
  [tickets.length > 0 && plural(tickets.length, 'ticket'), delegations.length > 0 && plural(delegations.length, 'delegation')].filter(Boolean).join(', ');

export interface HeadNotice {
  /** The team whose head has waited longest with it. */
  teamId: string;
  team: string;
  otherTeams: number;
  late: boolean;
  /** "2 checklists are late with the team head" */
  title: string;
  /** "more than 10 days" */
  waited: string;
}

/** What team heads still have to approve, in one line. Counts only the late ones when there are any. */
export const headNotice = (work: readonly QueueWork[], now: number): HeadNotice | null => {
  const heads = waitingWithHeads(work, now);
  if (heads.length === 0) return null;
  const late = heads.some((head) => head.late > 0);
  const counted = late ? heads.filter((head) => head.late > 0) : heads;
  const held = work.filter((w) => w.withHead && (!late || hodWaitOf(w.since, now)));
  const oldest = held.reduce((first, w) => (w.since < first.since ? w : first));
  const nouns = new Set(counted.map(({ noun }) => noun));
  const days = Math.floor((now - oldest.since) / DAY_MS);
  return {
    teamId: oldest.teamIds[0],
    team: oldest.team,
    otherTeams: counted.length - 1,
    late,
    title: `${plural(held.length, nouns.size === 1 ? [...nouns][0] : 'item')} ${held.length === 1 ? 'is' : 'are'} ${late ? 'late' : 'waiting'} with the team head`,
    waited: days > 0 ? `more than ${plural(days, 'day')}` : 'less than a day',
  };
};
