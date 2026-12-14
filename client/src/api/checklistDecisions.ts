import { apiFetch } from './http';

export type ChecklistDecisionAction = 'APPROVE' | 'REJECT' | 'SEND_BACK';

export type ChecklistDecision = {
  id: string;
  instanceId: string;
  title: string;
  storeName: string | null;
  action: ChecklistDecisionAction;
  at: string;
  actorName: string;
  note: string | null;
  itemCount: number | null;
  isLatest: boolean;
  isApprovedNow: boolean;
};

export type ChecklistDecisionPage = {
  data: ChecklistDecision[];
  meta: { page: number; total: number; hasNext: boolean; approved: number; sentBack: number };
};

export type ChecklistDecisionParams = {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
};

export const checklistDecisionApi = {
  list: ({ from, to, page, limit }: ChecklistDecisionParams = {}) => {
    const params = new URLSearchParams();
    if (from) params.set('from', from);
    if (to) params.set('to', to);
    if (page) params.set('page', String(page));
    if (limit) params.set('limit', String(limit));
    const query = params.toString();
    return apiFetch<{ success: boolean } & ChecklistDecisionPage>(`/checklist-instances/decisions${query ? `?${query}` : ''}`);
  },
};
