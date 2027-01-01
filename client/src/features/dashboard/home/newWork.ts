import type { Notification } from '../../../api/notifications';
import { notificationPath } from '../../notifications/notificationDisplay';
import type { WorkKind } from '../../workPage/workKinds';
import { readNotice } from '../noticeText';

/** The notices that mean work was given to this person. Everything else waits in the bell. */
const GIVEN: Record<string, WorkKind> = {
  TASK_ASSIGNED: 'delegation',
  TASK_ASSIGNMENT_APPROVED: 'delegation',
  TICKET_ASSIGNED: 'ticket',
  TICKET_ASSIGNMENT_APPROVED: 'ticket',
  TICKET_TO_DEPARTMENT: 'ticket',
  TICKET_CLAIMABLE: 'ticket',
  TICKET_GIVEN_TO_CLAIM: 'ticket',
  TICKET_REDIRECTED: 'ticket',
  CHECKLIST_OPENED: 'checklist',
};

export interface NewWorkItem {
  id: string;
  kind: WorkKind;
  title: string;
  detail: string;
  to: string;
}

/** Unread work given after `since`, newest first and each piece once. */
export const newWorkSince = (notices: readonly Notification[], since: number): NewWorkItem[] => {
  const seen = new Set<string>();
  return [...notices]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .flatMap((n) => {
      const kind = GIVEN[n.type];
      const to = notificationPath(n);
      if (!kind || !to || n.isRead || Date.parse(n.createdAt) <= since || seen.has(to)) return [];
      seen.add(to);
      return [{ id: n.id, kind, to, ...readNotice(n.title, n.message) }];
    });
};
