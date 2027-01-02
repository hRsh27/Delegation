import type { DayPart } from '../lib/dayPart';
import { apiFetch } from './http';
import type { Role } from './auth';

export type ApprovalCoverRow = {
  id: string;
  fromUserId: string;
  toUserId: string;
  fromName: string;
  toName: string;
  fromRole: Role;
  fromDepartmentId: string | null;
  startsAt: string;
  endsAt: string;
  note: string | null;
  active: boolean;
};

export type ApprovalCoverList = { given: ApprovalCoverRow[]; received: ApprovalCoverRow[] };

export type CoverAway = { from: string; to: string; dayPart?: DayPart; kind: 'LEAVE' | 'LEAVE_PENDING' | 'COVERED' };

export type CoverPerson = { id: string; name: string; role: Role; departmentId: string | null; departmentName: string | null; occupation?: string | null; away: CoverAway[] };

export type NewApprovalCover = { toUserId: string; startsAt?: string; endsAt: string; note?: string };

export const approvalCoverApi = {
  list: () => apiFetch<{ success: boolean; data: ApprovalCoverList }>('/approval-cover').then((r) => r.data),

  people: () => apiFetch<{ success: boolean; data: CoverPerson[] }>('/approval-cover/people').then((r) => r.data),

  create: (payload: NewApprovalCover) =>
    apiFetch<{ success: boolean; data: { id: string } }>('/approval-cover', { method: 'POST', body: JSON.stringify(payload) }),

  restore: (id: string) => apiFetch<{ success: boolean }>(`/approval-cover/${id}/restore`, { method: 'POST' }),

  remove: (id: string) => apiFetch<{ success: boolean }>(`/approval-cover/${id}`, { method: 'DELETE' }),
};
