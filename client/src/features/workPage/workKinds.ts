import { ClipboardCheck, ClipboardList, ListTodo, TicketCheck } from 'lucide-react';
import type { PhoneStatus } from '../tasks/phone/phoneTaskDisplay';

export type WorkKind = 'ticket' | 'delegation' | 'checklist' | 'todo';

/** The icon and colour of each kind of work, wherever kinds are listed together. */
export const WORK_KIND: Record<WorkKind, PhoneStatus> = {
  ticket: { label: 'Tickets', icon: TicketCheck, tone: 'bg-solid-ticket' },
  delegation: { label: 'Delegations', icon: ClipboardList, tone: 'bg-solid-delegation' },
  checklist: { label: 'Checklists', icon: ClipboardCheck, tone: 'bg-solid-checklist' },
  todo: { label: 'To-do', icon: ListTodo, tone: 'bg-solid-todo' },
};
