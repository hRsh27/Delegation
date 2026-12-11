import { useMemo } from 'react';
import { useNotificationsQuery } from '../notifications/hooks';
import { useTodosQuery } from '../todo/hook';
import { notificationPath } from '../notifications/notificationDisplay';
import { useSharedNow } from '../../lib/useSharedNow';
import { readNotice } from './noticeText';

/** Unread notification types that mean "something new needs you", by dashboard module key. */
const GIVEN_TYPES: Record<string, ReadonlySet<string>> = {
  delegation: new Set(['TASK_ASSIGNED', 'TASK_ASSIGNMENT_APPROVED', 'TASK_AWAITING_HEAD']),
  tickets: new Set(['TICKET_ASSIGNED', 'TICKET_ASSIGNMENT_APPROVED', 'TICKET_TO_DEPARTMENT', 'TICKET_AWAITING_HEAD', 'TICKET_CLAIMABLE', 'TICKET_GIVEN_TO_CLAIM', 'TICKET_REDIRECTED']),
  checklist: new Set(['CHECKLIST_OPENED', 'CHECKLIST_PENDING_VERIFICATION']),
  approvals: new Set(['CHECKLIST_PENDING_VERIFICATION', 'TICKET_AWAITING_HEAD', 'TASK_AWAITING_HEAD', 'LEAVE_REQUESTED', 'LEAVE_FINAL_APPROVAL']),
};

const DAY_MS = 86_400_000;

export interface NewItem {
  id: string;
  title: string;
  detail: string;
  href: string;
  /** When the notice was raised, ISO. */
  at?: string;
  /** The checklist run it is about, so the popup can show its score. */
  runId?: string;
}

const MODULE_HREF: Record<string, string> = { delegation: '/tasks', tickets: '/tickets', checklist: '/checklists', approvals: '/approvals' };

/** The unread "new for you" items one dashboard module has, newest first. Reading the notification clears it. A to-do is new for a day. */
export const useNewItems = (moduleKey: string): NewItem[] => {
  const { data } = useNotificationsQuery();
  const { data: todos } = useTodosQuery(moduleKey === 'todo');
  const now = useSharedNow();
  return useMemo(() => {
    if (moduleKey === 'todo') {
      const since = now - DAY_MS;
      return (todos ?? [])
        .filter((t) => !t.completed && new Date(t.createdAt).getTime() >= since)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .map((t) => ({ id: t.id, title: t.text, detail: 'To-do added today', href: '/todo', at: t.createdAt }));
    }
    const types = GIVEN_TYPES[moduleKey];
    if (!types) return [];
    return (data ?? [])
      .filter((n) => !n.isRead && types.has(n.type))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((n) => ({
        id: n.id,
        ...readNotice(n.title, n.message),
        href: notificationPath(n) ?? MODULE_HREF[moduleKey] ?? '/',
        at: n.createdAt,
        runId: n.checklistInstanceId ?? undefined,
      }));
  }, [data, todos, moduleKey, now]);
};

/** How many new items a dashboard module has. */
export const useNewGiven = (moduleKey: string): number => useNewItems(moduleKey).length;
