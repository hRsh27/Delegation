import {
  Activity, AlarmClock, ArrowRight, Ban, Bell, CalendarClock, CalendarOff, Check, ClipboardCheck, ClipboardList, DoorOpen, Flag, Handshake, Hourglass, ListTodo, MessageSquare, Pause, Plus, Siren, TicketCheck, UserCheck, UserPlus, UserX, X, type LucideIcon,
} from 'lucide-react';
import { dayFromKey, keyFromDay, monthText, weekdayText } from '../../lib/dayText';
import type { Notification } from '@/api/notifications';

interface Look {
  match: string;
  icon: LucideIcon;
  tone: string;
}

const BAD = 'bg-alert';
const WAIT = 'bg-solid-todo';
const GOOD = 'bg-success-strong';
const INFO = 'bg-primary-600';

/** What happened, as the small round mark on the tile. The first match wins. */
const OUTCOME: readonly Look[] = [
  { match: 'ESCALATION', icon: Siren, tone: BAD },
  { match: 'RISK_CRITICAL', icon: Siren, tone: BAD },
  { match: 'BACKUP_FAILED', icon: Siren, tone: BAD },
  { match: 'DECLINED', icon: Ban, tone: BAD },
  { match: 'CHECKLIST_ALARM', icon: AlarmClock, tone: WAIT },
  { match: 'TICKET_STALE', icon: Activity, tone: WAIT },
  { match: 'AWAITING_HEAD', icon: Hourglass, tone: WAIT },
  { match: 'TICKET_PROGRESS', icon: Activity, tone: INFO },
  { match: 'HOD_APPROVED', icon: Check, tone: GOOD },
  { match: 'DUE_SOON', icon: AlarmClock, tone: WAIT },
  { match: 'HANDED_OVER', icon: Handshake, tone: INFO },
  { match: 'COMMENT', icon: MessageSquare, tone: INFO },
  { match: 'OPENED', icon: DoorOpen, tone: GOOD },
  { match: 'DUE_COUNTDOWN', icon: CalendarClock, tone: INFO },
  { match: 'UPCOMING', icon: CalendarClock, tone: INFO },
  { match: 'REVIEWER_ADDED', icon: Plus, tone: INFO },
  { match: 'UNCLAIMED', icon: UserX, tone: WAIT },
  { match: 'UNASSIGNED', icon: UserX, tone: WAIT },
  { match: '_STATUS', icon: ArrowRight, tone: INFO },
  { match: 'APPROVED', icon: Check, tone: GOOD },
  { match: 'REJECTED', icon: X, tone: BAD },
  { match: 'OVERDUE', icon: AlarmClock, tone: BAD },
  { match: 'FLAG', icon: Flag, tone: BAD },
  { match: 'ON_HOLD', icon: Pause, tone: WAIT },
  { match: 'PENDING_VERIFICATION', icon: Hourglass, tone: WAIT },
  { match: 'REMINDER', icon: AlarmClock, tone: WAIT },
  { match: 'ASSIGNED', icon: Plus, tone: INFO },
];

const PLAIN_TILE = 'bg-text-light/15 text-text-secondary';

/** What it is about, as the tile in that kind's own colour. */
const KIND: ReadonlyArray<Look & { label: string }> = [
  { match: 'TICKET', icon: TicketCheck, tone: 'bg-activity-ticket/15 text-activity-ticket', label: 'Ticket' },
  { match: 'TASK', icon: ClipboardList, tone: 'bg-activity-delegation/15 text-activity-delegation', label: 'Delegation' },
  { match: 'CHECKLIST', icon: ClipboardCheck, tone: 'bg-activity-checklist/15 text-activity-checklist', label: 'Checklist' },
  { match: 'LEAVE', icon: CalendarOff, tone: PLAIN_TILE, label: 'Leave' },
  { match: 'TODO', icon: ListTodo, tone: 'bg-activity-todo/15 text-activity-todo', label: 'To-do' },
  { match: 'APPROVAL_COVER', icon: UserCheck, tone: PLAIN_TILE, label: 'Approval cover' },
  { match: 'ACCESS', icon: UserPlus, tone: PLAIN_TILE, label: 'Access' },
];

export const notificationLook = (type: string) => {
  const kind = KIND.find((k) => type.startsWith(k.match));
  const outcome = OUTCOME.find((o) => type.includes(o.match));
  return {
    icon: kind?.icon ?? Bell,
    tile: kind?.tone ?? PLAIN_TILE,
    badge: outcome && { icon: outcome.icon, tone: outcome.tone },
    kindLabel: kind?.label ?? 'Update',
  };
};

// One notice about several checklists has no single run to open. Keep in step with pathFor in server/src/modules/notifications/pushRules.ts.
const MY_CHECKLISTS_TYPES: ReadonlySet<string> = new Set(['CHECKLIST_REMINDER_NUDGE', 'CHECKLIST_UPCOMING', 'CHECKLIST_DUE_COUNTDOWN', 'CHECKLIST_OVERDUE']);

export const notificationPath = (n: Pick<Notification, 'ticketId' | 'taskId' | 'checklistInstanceId'> & { type?: string }) => {
  if (n.type?.startsWith('SYSTEM_')) return '/admin/system-health';
  if (n.type === 'WORK_HANDED_OVER') return '/';
  if (n.type?.startsWith('LEAVE_')) return '/leave';
  if (n.type?.startsWith('ACCESS_')) return '/admin/directory?tab=users';
  if (n.type?.startsWith('TODO_')) return '/todo';
  if (n.type?.startsWith('APPROVAL_COVER_')) return '/tickets/approvals';
  if (n.ticketId) return `/tickets?open=${n.ticketId}`;
  if (n.taskId) return `/tasks?open=${n.taskId}`;
  if (n.checklistInstanceId) return `/checklists/${n.checklistInstanceId}`;
  if (n.type && MY_CHECKLISTS_TYPES.has(n.type)) return '/checklists';
  return null;
};

export const formatNotificationTime = (iso: string) => {
  const date = new Date(iso);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });
  if (date.toDateString() === now.toDateString()) return `Today, ${time}`;
  if (date.toDateString() === yesterday.toDateString()) return `Yesterday, ${time}`;
  const day = date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
  return `${day}, ${time}`;
};

export const formatRelativeShort = (iso: string) => {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
};

const DAY_MS = 86_400_000;

/** At the end of a row: "Now", "6 min", "1 h", then the day it came, "Thu" or "28 Dec". */
export const shortWhen = (iso: string, now: number) => {
  const at = new Date(iso);
  const minutes = Math.floor((now - at.getTime()) / 60_000);
  if (minutes < 1) return 'Now';
  const daysAgo = Math.round((dayFromKey(keyFromDay(new Date(now))).getTime() - dayFromKey(keyFromDay(at)).getTime()) / DAY_MS);
  if (daysAgo === 0) return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h`;
  return daysAgo < 7 ? weekdayText(at) : `${at.getDate()} ${monthText(at)}`;
};

export interface NotificationGroup {
  label: 'Today' | 'Yesterday' | 'Earlier';
  items: Notification[];
}

export const groupNotifications = (list: Notification[]): NotificationGroup[] => {
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);
  const buckets: NotificationGroup[] = [
    { label: 'Today', items: [] },
    { label: 'Yesterday', items: [] },
    { label: 'Earlier', items: [] },
  ];
  const bucketOf: Record<string, NotificationGroup> = { [now.toDateString()]: buckets[0], [yesterday.toDateString()]: buckets[1] };
  for (const n of list) (bucketOf[new Date(n.createdAt).toDateString()] ?? buckets[2]).items.push(n);
  return buckets.filter((b) => b.items.length > 0);
};

export type NotificationEntry =
  | { kind: 'single'; item: Notification }
  | { kind: 'cluster'; type: string; items: Notification[] };

const CLUSTER_MIN = 3;

export const clusterNotifications = (list: Notification[]): NotificationEntry[] => {
  const byType = new Map<string, Notification[]>();
  for (const n of list) byType.set(n.type, [...(byType.get(n.type) ?? []), n]);
  const placed = new Set<string>();
  const entries: NotificationEntry[] = [];
  for (const n of list) {
    const same = byType.get(n.type) ?? [n];
    if (same.length < CLUSTER_MIN) {
      entries.push({ kind: 'single', item: n });
      continue;
    }
    if (placed.has(n.type)) continue;
    placed.add(n.type);
    entries.push({ kind: 'cluster', type: n.type, items: same });
  }
  return entries;
};

const quoted = (n: Notification) => /"([^"]+)"/.exec(n.message)?.[1];

/** The piece of work a notice is about, by name, or else what the notice says. */
export const subjectOf = (n: Notification): string => quoted(n) ?? n.message;

/** The names of what several notices are about: "Label every cable, Test the battery and 2 more". */
export const clusterLine = (list: Notification[]): string => {
  const names = [...new Set(list.map((n) => quoted(n) ?? n.title))];
  const shown = names.slice(0, 2).join(', ');
  return names.length > 2 ? `${shown} and ${names.length - 2} more` : shown;
};

const CLUSTER_WORDS: ReadonlyArray<{ match: string; say: (count: string) => string }> = [
  { match: '_OVERDUE', say: (count) => `${count} are late` },
  { match: '_DUE_SOON', say: (count) => `${count} are due soon` },
  { match: '_PENDING_VERIFICATION', say: (count) => `${count} need your approval` },
  { match: '_AWAITING_HEAD', say: (count) => `${count} need your approval` },
  { match: '_ASSIGNED', say: (count) => `${count} given to you` },
];

/** "3 delegations are late". Null when one notice may cover several records, or the same record twice, so the count would be wrong. */
export const clusterTitle = (list: Notification[]): string | null => {
  const [first] = list;
  const words = first && CLUSTER_WORDS.find((w) => first.type.endsWith(w.match));
  if (!words) return null;
  const records = new Set(list.map((n) => n.ticketId ?? n.taskId ?? n.checklistInstanceId).filter(Boolean));
  if (records.size !== list.length) return null;
  return words.say(`${list.length} ${notificationLook(first.type).kindLabel.toLowerCase()}s`);
};

export type KindFilter = 'all' | 'tickets' | 'delegations' | 'checklists' | 'other';

const KIND_FILTER_LABELS: Record<Exclude<KindFilter, 'all' | 'other'>, string> = {
  tickets: 'Ticket',
  delegations: 'Delegation',
  checklists: 'Checklist',
};

const MAIN_KIND_LABELS = new Set(Object.values(KIND_FILTER_LABELS));

export const matchesKind = (type: string, filter: KindFilter) => {
  if (filter === 'all') return true;
  const label = notificationLook(type).kindLabel;
  return filter === 'other' ? !MAIN_KIND_LABELS.has(label) : label === KIND_FILTER_LABELS[filter];
};

export const KIND_FILTERS: ReadonlyArray<{ key: KindFilter; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'tickets', label: 'Tickets' },
  { key: 'delegations', label: 'Delegations' },
  { key: 'checklists', label: 'Checklists' },
  { key: 'other', label: 'Other' },
];
