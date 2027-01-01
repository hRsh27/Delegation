import type { Priority } from '../../../api/ticket';
import type { TicketBulkImportApplyRow, TicketBulkImportMatchedRow } from '../../../api/ticketBulkImport';
import type { MatchConfidence } from '../../../api/matchConfidence';

export type TicketReviewRow = {
  rowIndex: number;
  raw: TicketBulkImportMatchedRow['raw'];
  title: string;
  description: string;
  assigneeId: string;
  assigneeConfidence: MatchConfidence;
  departmentId: string;
  departmentConfidence: MatchConfidence;
  storeId: string;
  storeConfidence: MatchConfidence;
  categoryId: string;
  categoryConfidence: MatchConfidence;
  subcategoryId: string;
  subcategoryConfidence: MatchConfidence;
  priority: Priority;
  tatHours: string;
  tatHoursInvalid: boolean;
  tagIds: string[];
  unmatchedLabelNames: string[];
  excluded: boolean;
};

export const toReviewRow = (r: TicketBulkImportMatchedRow): TicketReviewRow => ({
  rowIndex: r.rowIndex,
  raw: r.raw,
  title: r.raw.title,
  description: r.raw.description ?? '',
  assigneeId: r.assigneeId ?? '',
  assigneeConfidence: r.assigneeMatchConfidence,
  departmentId: r.departmentId ?? '',
  departmentConfidence: r.departmentMatchConfidence,
  storeId: r.storeId ?? '',
  storeConfidence: r.storeMatchConfidence,
  categoryId: r.categoryId ?? '',
  categoryConfidence: r.categoryMatchConfidence,
  subcategoryId: r.subcategoryId ?? '',
  subcategoryConfidence: r.subcategoryMatchConfidence,
  priority: r.priority,
  tatHours: r.tatHours != null ? String(r.tatHours) : '',
  tatHoursInvalid: r.tatHoursInvalid,
  tagIds: r.tagIds,
  unmatchedLabelNames: r.unmatchedLabelNames,
  excluded: false,
});

export type TicketRoute = 'auto' | 'manual' | 'none';

/** A category routes the ticket by itself; a team or person is a manual choice. */
export const routeOf = (r: Pick<TicketReviewRow, 'categoryId' | 'departmentId' | 'assigneeId'>): TicketRoute => {
  if (r.categoryId) return 'auto';
  return r.departmentId || r.assigneeId ? 'manual' : 'none';
};

const MAX_TAT_HOURS = 24 * 90;

export const isTatBad = (r: Pick<TicketReviewRow, 'tatHours' | 'tatHoursInvalid'>) =>
  r.tatHoursInvalid || (!!r.tatHours.trim() && !(Number(r.tatHours) > 0 && Number(r.tatHours) <= MAX_TAT_HOURS));

/** What stops a row from becoming a ticket, said as the next thing to do. Null when nothing does. */
export const rowProblem = (r: TicketReviewRow, needsSubcategory: (categoryId: string) => boolean): string | null => {
  if (!r.title.trim()) return 'Add a title';
  if (!r.description.trim()) return 'Say what is wrong';
  if (r.raw.categoryName && !r.categoryId) return `No category called ${r.raw.categoryName}`;
  if (r.raw.departmentName && !r.departmentId) return `No team called ${r.raw.departmentName}`;
  if (routeOf(r) === 'none' && !r.raw.assigneeName) return 'Pick a category or a team';
  if (r.categoryId && needsSubcategory(r.categoryId) && !r.subcategoryId) return 'Pick the problem';
  if (r.raw.assigneeName && !r.assigneeId) return `Nobody called ${r.raw.assigneeName}`;
  if (r.raw.storeName && !r.storeId) return `No store called ${r.raw.storeName}`;
  return isTatBad(r) ? 'Check the due time' : null;
};

export const isRowResolved = (r: TicketReviewRow, needsSubcategory: (categoryId: string) => boolean) => rowProblem(r, needsSubcategory) === null;

/** Names in the sheet that were close to one here, but not the same. */
export const guessedFields = (r: TicketReviewRow): string[] =>
  ([['category', r.categoryConfidence], ['problem', r.subcategoryConfidence], ['team', r.departmentConfidence], ['person', r.assigneeConfidence], ['store', r.storeConfidence]] as const)
    .filter(([, confidence]) => confidence === 'fuzzy')
    .map(([name]) => name);

export const toApplyRow = (r: TicketReviewRow): TicketBulkImportApplyRow => ({
  rowIndex: r.rowIndex,
  title: r.title.trim(),
  description: r.description.trim(),
  assigneeId: r.assigneeId || undefined,
  priority: r.priority,
  departmentId: r.departmentId || undefined,
  storeId: r.storeId || undefined,
  categoryId: r.categoryId || undefined,
  subcategoryId: r.subcategoryId || undefined,
  tatHours: r.tatHours.trim() ? Number(r.tatHours) : undefined,
  tagIds: r.tagIds.length ? r.tagIds : undefined,
});
