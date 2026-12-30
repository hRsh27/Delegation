import type { LeaveEntry, LeaveStatus } from '../../api/leave';

export const DAY = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
const DAY_MS = 86_400_000;

export const asUtc = (date: string) => new Date(`${date}T00:00:00Z`);
export const addDays = (date: string, n: number) => new Date(asUtc(date).getTime() + n * DAY_MS).toISOString().slice(0, 10);
export const daysBetween = (from: string, to: string) => Math.round((asUtc(to).getTime() - asUtc(from).getTime()) / DAY_MS);
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

type Span = Pick<LeaveEntry, 'startDate' | 'endDate'>;

export const leaveRange = (entry: Span) =>
  entry.startDate === entry.endDate ? DAY.format(asUtc(entry.startDate)) : `${DAY.format(asUtc(entry.startDate))} to ${DAY.format(asUtc(entry.endDate))}`;

export const leaveDays = (entry: Span) => plural(daysBetween(entry.startDate, entry.endDate) + 1, 'day', 'days');

export const openWorkText = (entry: Pick<LeaveEntry, 'openTickets' | 'openDelegations'>) =>
  [entry.openTickets > 0 && plural(entry.openTickets, 'ticket', 'tickets'), entry.openDelegations > 0 && plural(entry.openDelegations, 'delegation', 'delegations')]
    .filter(Boolean)
    .join(' and ');

export type Phase = 'now' | 'coming' | 'recent';
export type StatusKey = Phase | 'pending' | 'final' | 'declined';
export type GroupKey = 'decide' | 'mine' | 'waiting' | Phase;
export type Show = 'all' | Phase;
export type StatusFilter = 'all' | 'pending' | 'approved' | 'declined';
export type LeaveView = 'cards' | 'list' | 'table';

export interface LeaveGroup {
  key: GroupKey;
  entries: LeaveEntry[];
}

export interface LeaveActions {
  onApprove?: (entry: LeaveEntry) => void;
  onDecline?: (entry: LeaveEntry) => void;
  onRemove?: (entry: LeaveEntry) => void;
}

export const WEEK = 7;

export const STATUS_FILTERS: readonly StatusFilter[] = ['all', 'pending', 'approved', 'declined'];
export const STATUS_FILTER_LABEL: Record<StatusFilter, string> = { all: 'All', pending: 'Pending', approved: 'Approved', declined: 'Declined' };
export const STATUS_FILTER_OF: Record<LeaveStatus, Exclude<StatusFilter, 'all'>> = { PENDING: 'pending', PENDING_FINAL: 'pending', APPROVED: 'approved', DECLINED: 'declined' };

export const VIEW_KEYS: readonly LeaveView[] = ['cards', 'list', 'table'];

export const GROUP_ORDER: readonly GroupKey[] = ['decide', 'mine', 'waiting', 'now', 'coming', 'recent'];
export const GROUP_META: Record<GroupKey, { title: string; hint?: string }> = {
  decide: { title: 'Waiting for your decision', hint: 'Decide within a day. A request nobody decides is approved automatically at the time shown.' },
  mine: { title: 'Your requests' },
  waiting: { title: 'Waiting for approval', hint: 'Approved automatically at the time shown if nobody decides.' },
  now: { title: 'On leave now' },
  coming: { title: 'Coming up' },
  recent: { title: 'Last 30 days' },
};

const PHASE_RULES: [Phase, (entry: Span, today: string) => boolean][] = [
  ['coming', (entry, today) => entry.startDate > today],
  ['recent', (entry, today) => entry.endDate < today],
];

export const phaseOf = (entry: Span, today: string): Phase =>
  PHASE_RULES.find(([, applies]) => applies(entry, today))?.[0] ?? 'now';

const REQUEST_KEY: Record<Exclude<LeaveStatus, 'APPROVED'>, StatusKey> = { PENDING: 'pending', PENDING_FINAL: 'final', DECLINED: 'declined' };

export const statusKeyOf = (entry: LeaveEntry, today: string): StatusKey =>
  entry.status === 'APPROVED' ? phaseOf(entry, today) : REQUEST_KEY[entry.status];

export const groupOf = (entry: LeaveEntry, today: string): GroupKey | null => {
  if (entry.status === 'APPROVED') return phaseOf(entry, today);
  if (entry.mine) return 'mine';
  if (entry.status === 'DECLINED') return null;
  return entry.canDecide ? 'decide' : 'waiting';
};

export const isAwaitingDecision = (entry: Pick<LeaveEntry, 'status'>) => entry.status === 'PENDING' || entry.status === 'PENDING_FINAL';

const MOMENT = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

/** "Tue, 16 Dec, 10:00 am": when a waiting request is approved automatically. */
export const autoApproveMoment = (entry: Pick<LeaveEntry, 'autoApproveAt'>) => (entry.autoApproveAt ? MOMENT.format(new Date(entry.autoApproveAt)) : null);

const SHORT_MOMENT = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });

/** "Auto-approves 16 Dec, 10:00 am" for list and table rows (short enough for a 320px phone), or nothing once decided. */
export const autoApproveShort = (entry: Pick<LeaveEntry, 'autoApproveAt'>) =>
  (entry.autoApproveAt ? `Auto-approves ${SHORT_MOMENT.format(new Date(entry.autoApproveAt))}` : '');

/** What happens next to a waiting request, for the request card. */
export const autoApproveText = (entry: LeaveEntry) => {
  const when = autoApproveMoment(entry);
  if (!when) return entry.mine ? 'Your HOD, Admin or PC decides on it.' : 'The HOD, Admin or PC decides on it.';
  if (entry.mine) return `Approved automatically on ${when} unless it is declined first.`;
  return entry.canDecide ? `Approved automatically on ${when} unless you decline it first.` : `Approved automatically on ${when} if nobody decides.`;
};

const HOUR_MS = 3_600_000;

/** A length of time in its two largest units, such as "1 day 4 h", "5 h" or "20 min". */
const spanText = (ms: number): string => {
  const hours = Math.floor(ms / HOUR_MS);
  if (hours < 1) return `${Math.max(1, Math.floor(ms / 60_000))} min`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return [days > 0 && plural(days, 'day', 'days'), rest > 0 && `${rest} h`].filter(Boolean).join(' ');
};

export interface DecisionTime {
  late: boolean;
  text: string;
}

/** How a decision stands against its one day: the time left while it waits, how late it is, or how late it was. Null when it was decided in time. */
export const decisionTime = (entry: Pick<LeaveEntry, 'status' | 'decideBy' | 'decidedAt'>, now: number): DecisionTime | null => {
  if (!entry.decideBy) return null;
  const waiting = isAwaitingDecision(entry);
  if (!waiting && !entry.decidedAt) return null;
  const over = (waiting ? now : Date.parse(entry.decidedAt!)) - Date.parse(entry.decideBy);
  if (over > 0) return { late: true, text: waiting ? `Late by ${spanText(over)}` : `Decided ${spanText(over)} late` };
  return waiting ? { late: false, text: `${spanText(-over)} left` } : null;
};

const QUIET_KEYS: ReadonlySet<StatusKey> = new Set<StatusKey>(['recent', 'declined']);

export const stillOpenText = (entry: LeaveEntry, today: string) => (QUIET_KEYS.has(statusKeyOf(entry, today)) ? '' : openWorkText(entry));

const MINE_REMOVE_LABEL: Record<LeaveStatus, string> = {
  PENDING: 'Withdraw your request',
  PENDING_FINAL: 'Withdraw your request',
  DECLINED: 'Dismiss this request',
  APPROVED: 'Cancel your leave',
};

export const removeLabel = (entry: LeaveEntry) => (entry.mine ? MINE_REMOVE_LABEL[entry.status] : `Remove leave for ${entry.userName}`);

interface RemoveCopy {
  title: string;
  description: string;
  confirmLabel: string;
  toast: string;
}

const MINE_COPY: Record<LeaveStatus, (entry: LeaveEntry) => RemoveCopy> = {
  PENDING: (entry) => ({ title: 'Withdraw this request?', description: `${leaveRange(entry)}. Your manager will no longer see it.`, confirmLabel: 'Withdraw', toast: 'Request withdrawn.' }),
  PENDING_FINAL: (entry) => ({ title: 'Withdraw this request?', description: `${leaveRange(entry)}. Your manager will no longer see it.`, confirmLabel: 'Withdraw', toast: 'Request withdrawn.' }),
  DECLINED: () => ({ title: 'Dismiss this request?', description: 'It is removed from your list.', confirmLabel: 'Dismiss', toast: 'Request dismissed.' }),
  APPROVED: () => ({ title: 'Cancel your leave?', description: 'Your checklists run on these days again.', confirmLabel: 'Cancel leave', toast: 'Leave cancelled. Your checklists come back.' }),
};

const approvedRemoveCopy = (entry: LeaveEntry, today: string): RemoveCopy => ({
  title: `Remove leave for ${entry.userName}?`,
  description: entry.startDate <= today ? 'Their checklists come back for the days still ahead. Days already passed stay as they are.' : 'Their checklists will run on these days again.',
  confirmLabel: 'Remove leave',
  toast: 'Leave removed. Their checklists come back.',
});

const pendingRemoveCopy = (entry: LeaveEntry): RemoveCopy => ({
  title: `Remove the request from ${entry.userName}?`,
  description: 'It is deleted without a decision. Decline it instead if they should be told why.',
  confirmLabel: 'Remove',
  toast: 'Request removed.',
});

const OTHER_COPY: Record<LeaveStatus, (entry: LeaveEntry, today: string) => RemoveCopy> = {
  PENDING: pendingRemoveCopy,
  PENDING_FINAL: pendingRemoveCopy,
  DECLINED: approvedRemoveCopy,
  APPROVED: approvedRemoveCopy,
};

export const removeCopy = (entry: LeaveEntry, today: string): RemoveCopy =>
  (entry.mine ? MINE_COPY[entry.status](entry) : OTHER_COPY[entry.status](entry, today));

export interface LeaveViewProps {
  groups: LeaveGroup[];
  today: string;
  isBusy: (id: string) => boolean;
  actionsFor: (entry: LeaveEntry) => LeaveActions;
}
