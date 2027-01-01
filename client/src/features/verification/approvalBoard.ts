import type { ApprovalBoardEntry, ApprovalCounts } from '../../api/checklistInstances';
import { groupStores, sumOf, type StoreGroup } from '../checklist/storeBoard/groupStores';
import type { ResponseState } from './responseState';

/** How far back the cards and their responses count. Each step is one tap of "Show older". */
export const RANGE_STEPS = [30, 90, 365] as const;

export type RangeDays = (typeof RANGE_STEPS)[number];

export const rangeFrom = (value: string | null): RangeDays => RANGE_STEPS.find((days) => String(days) === value) ?? RANGE_STEPS[0];

export const nextRange = (days: RangeDays): RangeDays | undefined => RANGE_STEPS[RANGE_STEPS.indexOf(days) + 1];

export const rangeText = (days: RangeDays): string => (days === 365 ? 'Last 12 months' : `Last ${days} days`);

/** One checklist with its counts over every store, the store with most waiting first. */
export type ApprovalGroup = StoreGroup<ApprovalBoardEntry> & ApprovalCounts & Pick<ApprovalBoardEntry, 'lastSentAt'>;

export const boardGroups = (entries: readonly ApprovalBoardEntry[], search = '', storeId: string | null = null): ApprovalGroup[] => {
  const needle = search.trim().toLowerCase();
  const matching = entries.filter((entry) => (!storeId || entry.storeId === storeId) && (!needle || `${entry.name} ${entry.storeName}`.toLowerCase().includes(needle)));
  return groupStores(matching)
    .map((group) => ({
      ...group,
      stores: [...group.stores].sort((a, b) => b.pending - a.pending),
      lastSentAt: group.stores.reduce<string | null>((last, { lastSentAt }) => (lastSentAt && (!last || lastSentAt > last) ? lastSentAt : last), null),
      total: sumOf(group.stores, 'total'),
      pending: sumOf(group.stores, 'pending'),
      withOthers: sumOf(group.stores, 'withOthers'),
      approved: sumOf(group.stores, 'approved'),
      sentBack: sumOf(group.stores, 'sentBack'),
    }))
    .sort((a, b) => b.pending - a.pending || b.withOthers - a.withOthers || a.name.localeCompare(b.name));
};

/** The counts after decisions made on this page that are still being saved. */
export const countsAfter = (counts: ApprovalCounts, decided: readonly (ResponseState | 'waiting')[]): ApprovalCounts => {
  const approved = decided.filter((status) => status === 'approved').length;
  const sentBack = decided.filter((status) => status === 'sent_back').length;
  return {
    ...counts,
    pending: Math.max(0, counts.pending - decided.length),
    approved: counts.approved + approved,
    sentBack: counts.sentBack + sentBack,
  };
};

export const responsesPath = ({ definitionId, storeId }: Pick<ApprovalBoardEntry, 'definitionId' | 'storeId'>, days: RangeDays): string => {
  const query = new URLSearchParams({ store: storeId });
  if (days !== RANGE_STEPS[0]) query.set('days', String(days));
  return `/checklists/approvals/${definitionId}?${query}`;
};
