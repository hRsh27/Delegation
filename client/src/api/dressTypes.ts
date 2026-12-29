import { apiFetch } from './http';

export type DressTypeGender = 'FEMALE' | 'MALE';

export type DressType = {
  id: string;
  name: string;
  gender: DressTypeGender | null;
  isActive: boolean;
  peopleCount: number;
  auditQuestionCount: number;
};

export type DressTypePerson = { id: string; name: string; gender: DressTypeGender | null; occupation: string | null; store: string | null };

/** A dress type with what it checks and who wears it. AUDIT ones come from a uniform audit and are changed there. */
export type DressTypeOverview = DressType & {
  source: 'TYPE' | 'AUDIT';
  items: string[];
  people: DressTypePerson[];
  audits: { id: string; name: string; isActive: boolean }[];
};

export type CreateDressTypePayload = {
  name: string;
  gender?: DressTypeGender | null;
};

export type UpdateDressTypePayload = {
  name?: string;
  gender?: DressTypeGender | null;
  isActive?: boolean;
};

type ApiResponse<T> = { success: boolean; data: T };

export const dressTypeApi = {
  getAll: () => apiFetch<ApiResponse<DressType[]>>('/dress-types'),

  getOverview: () => apiFetch<ApiResponse<DressTypeOverview[]>>('/dress-types/overview'),

  create: (payload: CreateDressTypePayload) =>
    apiFetch<ApiResponse<DressType>>('/dress-types', { method: 'POST', body: JSON.stringify(payload) }),

  update: (id: string, payload: UpdateDressTypePayload) =>
    apiFetch<ApiResponse<DressType>>(`/dress-types/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),

  delete: (id: string) =>
    apiFetch<ApiResponse<{ deleted: boolean }>>(`/dress-types/${id}`, { method: 'DELETE' }),
};
