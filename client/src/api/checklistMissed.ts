import { apiFetch } from './http';
import type { ChecklistRecurrence } from './checklistDefinitions';

/** A checklist or audit that closed without being filled. */
export type MissedRun = {
  id: string;
  title: string;
  scoringMode: 'RULE' | 'POINTS';
  recurrence: ChecklistRecurrence;
  /** The day it was due. */
  periodStart: string;
  storeName: string | null;
  assigneeNames: string[];
  totalItems: number;
  doneItems: number;
};

export type MissedDay = { day: string; missed: number };

export type MissedRunsPage = {
  data: MissedRun[];
  meta: { page: number; total: number; hasNext: boolean; days: MissedDay[] };
};

export const checklistMissedApi = {
  list: ({ from, to, page = 1, limit }: { from: string; to: string; page?: number; limit: number }) =>
    apiFetch<{ success: boolean } & MissedRunsPage>(`/checklist-instances/missed?${new URLSearchParams({ from, to, page: String(page), limit: String(limit) })}`),
};
