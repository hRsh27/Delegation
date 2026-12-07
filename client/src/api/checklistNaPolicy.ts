import { apiFetch } from './http';

export type NaPolicyPayload = {
  departmentIds: string[];
  storeIds: string[];
  naAllowed?: boolean;
  naCommentRequired?: boolean;
};

export type NaPolicyResult = { departments: number; stores: number; people: number };

export const checklistNaPolicyApi = {
  update: (payload: NaPolicyPayload) =>
    apiFetch<{ success: boolean; data: NaPolicyResult }>('/checklist-na-policy', { method: 'PUT', body: JSON.stringify(payload) }),
};
