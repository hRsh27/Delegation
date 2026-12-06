import { apiFetch } from './http';
import type { Role } from './auth';

export type AccessRequestStatus = 'PENDING' | 'APPROVED' | 'DECLINED';

export type AccessRequest = {
  id: string;
  email: string;
  firstName: string;
  lastName: string | null;
  phone: string | null;
  note: string | null;
  status: AccessRequestStatus;
  reviewedAt: string | null;
  reviewNote: string | null;
  userId: string | null;
  createdAt: string;
};

export type GrantableRole = Exclude<Role, 'ADMIN' | 'OWNER'>;

export type ApproveAccessPayload = {
  role: GrantableRole;
  departmentId?: string;
  storeId?: string;
};

type Envelope<T> = { success: boolean; data: T };

export const accessRequestApi = {
  list: (status: AccessRequestStatus = 'PENDING') => apiFetch<Envelope<AccessRequest[]>>(`/access-requests?status=${status}`),
  count: () => apiFetch<Envelope<{ pending: number }>>('/access-requests/count'),
  approve: (id: string, payload: ApproveAccessPayload) =>
    apiFetch<Envelope<unknown>>(`/access-requests/${id}/approve`, { method: 'POST', body: JSON.stringify(payload) }),
  decline: (id: string, note?: string) =>
    apiFetch<{ success: boolean }>(`/access-requests/${id}/decline`, { method: 'POST', body: JSON.stringify({ note }) }),
};
