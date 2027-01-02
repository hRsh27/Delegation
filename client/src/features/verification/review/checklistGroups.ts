import { Check, Undo2 } from 'lucide-react';
import type { ApprovalBoardEntry } from '../../../api/checklistInstances';
import type { PhoneStatus } from '../../tasks/phone/phoneTaskDisplay';
import { entryKey } from '../../checklist/storeBoard/groupStores';
import type { WorkOf } from '../queue/queueWork';
import { RUN_STATUS } from './runStatus';

export type RunWork = WorkOf<'checklist'>;

/** One checklist at one store, with what waits and how many of its responses are approved. */
export interface ChecklistGroup {
  key: string;
  name: string;
  definitionId: string;
  /** Store and shutter work, listed first. */
  isVeryCritical: boolean;
  storeId: string;
  /** Said only when the list covers several stores. */
  storeName: string | null;
  runs: RunWork[];
  approved: number;
  /** Waiting for someone else, such as the team head. */
  withOthers: number;
  sentBack: number;
  total: number;
  /** When the newest response came in. */
  lastSentAt: string | null;
}

export interface ChecklistGroups {
  waiting: ChecklistGroup[];
  allApproved: ChecklistGroup[];
  /** Nothing waits here, and some are not approved: sent back, or with someone else. */
  others: ChecklistGroup[];
}

/** Puts the waiting runs under their checklists, and lists the checklists that have none after them. */
export const checklistGroups = (runs: readonly RunWork[], board: readonly ApprovalBoardEntry[]): ChecklistGroups => {
  const severalStores = new Set([...board.map((e) => e.storeId), ...runs.map((r) => r.storeId)]).size > 1;
  const groups = new Map<string, ChecklistGroup>();
  for (const entry of board) {
    const { definitionId, storeId, name, isVeryCritical, storeName, approved, withOthers, sentBack, total, lastSentAt } = entry;
    groups.set(entryKey(entry), { key: entryKey(entry), name, definitionId, isVeryCritical, storeId, storeName: severalStores ? storeName : null, runs: [], approved, withOthers, sentBack, total, lastSentAt });
  }
  for (const run of runs) {
    const { definitionId, storeId } = run.row.instance;
    const key = entryKey({ definitionId, storeId });
    const group = groups.get(key) ?? {
      key, name: run.title, definitionId, isVeryCritical: !!run.row.instance.isVeryCritical, storeId, storeName: severalStores ? run.row.storeName : null, runs: [], approved: 0, withOthers: 0, sentBack: 0, total: 0,
      lastSentAt: run.row.instance.submittedAt ?? null,
    };
    groups.set(key, { ...group, runs: [...group.runs, run] });
  }
  const all = [...groups.values()].sort((a, b) => Number(b.isVeryCritical) - Number(a.isVeryCritical) || b.runs.length - a.runs.length || a.name.localeCompare(b.name));
  const quiet = all.filter((g) => g.runs.length === 0);
  return {
    waiting: all.filter((g) => g.runs.length > 0),
    allApproved: quiet.filter((g) => g.total > 0 && g.approved === g.total),
    others: quiet.filter((g) => g.approved < g.total),
  };
};

export const groupLine = ({ storeName, runs, approved, withOthers, total }: ChecklistGroup): string =>
  [storeName, runs.length > 0 && `${runs.length} waiting`, withOthers > 0 && `${withOthers} with someone else`, total > 0 && `${approved} of ${total} approved`].filter(Boolean).join(' · ');

/** The checklists to list for a search or a filter. A filter is about the waiting ones, so those with nothing waiting step aside. */
export const boardFor = (board: readonly ApprovalBoardEntry[], shown: readonly RunWork[], search: string, filtered: boolean): readonly ApprovalBoardEntry[] => {
  const needle = search.trim().toLowerCase();
  if (!needle && !filtered) return board;
  return board.filter((entry) => shown.some((w) => w.row.instance.definitionId === entry.definitionId && w.storeId === entry.storeId)
    || (!filtered && entry.name.toLowerCase().includes(needle)));
};

/** Where a checklist stands, in one chip. */
export const groupStatus = ({ runs, withOthers, sentBack }: ChecklistGroup): Pick<PhoneStatus, 'icon' | 'tone' | 'label'> => {
  if (runs.length > 0) return { ...RUN_STATUS.waiting, label: `${runs.length} waiting` };
  if (withOthers > 0) return { ...RUN_STATUS.with_head, label: `${withOthers} with someone else` };
  if (sentBack > 0) return { icon: Undo2, tone: RUN_STATUS.sent_back.tone, label: `${sentBack} sent back` };
  return { icon: Check, tone: RUN_STATUS.approved.tone, label: 'Done' };
};
