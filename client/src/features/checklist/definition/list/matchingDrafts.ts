import type { Draft } from '../../../../api/drafts';
import type { ChecklistRecurrence } from '../../../../api/checklistDefinitions';

export interface DraftScope {
  search?: string;
  recurrence?: ChecklistRecurrence;
  storeId?: string;
  departmentId?: string;
  assigneeId?: string;
  createdFrom?: string;
}

const holds = (list: unknown, id: string) => Array.isArray(list) && list.includes(id);

/** The person's own unfinished checklists that fit the filters on the page. A draft has no department yet, so that filter leaves them all out. */
export const matchingDrafts = (drafts: readonly Draft[], { search = '', recurrence, storeId, departmentId, assigneeId, createdFrom }: DraftScope): Draft[] => {
  if (departmentId) return [];
  const term = search.trim().toLowerCase();
  return drafts.filter(({ title, payload, createdAt }) =>
    title.toLowerCase().includes(term)
    && (!recurrence || payload.recurrence === recurrence)
    && (!storeId || holds(payload.storeIds, storeId))
    && (!assigneeId || holds(payload.assigneeIds, assigneeId))
    && (!createdFrom || new Date(createdAt) >= new Date(createdFrom)));
};
