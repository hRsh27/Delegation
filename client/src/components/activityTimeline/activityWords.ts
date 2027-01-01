import type { ActivityEvent } from '../../api/activity';
import { getStatusChipMeta, type StatusChipStatus } from '../statusChip';

const STATUS_ALIAS: Record<string, StatusChipStatus> = { done: 'completed', todo: 'open' };

export const chipKey = (label: string | null | undefined): StatusChipStatus | null => {
  if (!label) return null;
  const key = label.trim().toLowerCase().replace(/\s+/g, '_');
  const alias = STATUS_ALIAS[key];
  if (alias) return alias;
  return getStatusChipMeta(key as StatusChipStatus) ? (key as StatusChipStatus) : null;
};

export const dayLabel = (date: Date) => {
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const full = date
    .toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', ...(date.getFullYear() === today.getFullYear() ? {} : { year: 'numeric' }) })
    .replace(/,/g, '');
  if (date.toDateString() === today.toDateString()) return { lead: 'Today', full };
  if (date.toDateString() === yesterday.toDateString()) return { lead: 'Yesterday', full };
  if (date.toDateString() === tomorrow.toDateString()) return { lead: 'Tomorrow', full };
  return { lead: null, full };
};

export const timeLabel = (date: Date) => date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
export const groupByDay = (events: ActivityEvent[]) => {
  const groups: { key: string; date: Date; events: ActivityEvent[] }[] = [];
  for (const e of events) {
    const date = new Date(e.at);
    const key = date.toDateString();
    const last = groups[groups.length - 1];
    if (last?.key === key) last.events.push(e);
    else groups.push({ key, date, events: [e] });
  }
  return groups;
};
