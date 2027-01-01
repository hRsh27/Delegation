import type { ApprovalBoardEntry } from '../../../api/checklistInstances';
import { entryKey } from '../../checklist/storeBoard/groupStores';
import type { WorkOf } from '../queue/queueWork';

export type RunWork = WorkOf<'checklist'>;

/** One checklist at one store, with what waits and how many of its responses are approved. */
export interface ChecklistGroup {
  key: string;
  name: string;
  definitionId: string;
  storeId: string;
  /** Said only when the list covers several stores. */
  storeName: string | null;
  runs: RunWork[];
  approved: number;
  /** Waiting for someone else, such as the team head. */
  withOthers: number;
  total: number;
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
    const { definitionId, storeId, name, storeName, approved, withOthers, total } = entry;
    groups.set(entryKey(entry), { key: entryKey(entry), name, definitionId, storeId, storeName: severalStores ? storeName : null, runs: [], approved, withOthers, total });
  }
  for (const run of runs) {
    const { definitionId, storeId } = run.row.instance;
    const key = entryKey({ definitionId, storeId });
    const group = groups.get(key) ?? { key, name: run.title, definitionId, storeId, storeName: severalStores ? run.row.storeName : null, runs: [], approved: 0, withOthers: 0, total: 0 };
    groups.set(key, { ...group, runs: [...group.runs, run] });
  }
  const all = [...groups.values()].sort((a, b) => b.runs.length - a.runs.length || a.name.localeCompare(b.name));
  const quiet = all.filter((g) => g.runs.length === 0);
  return {
    waiting: all.filter((g) => g.runs.length > 0),
    allApproved: quiet.filter((g) => g.total > 0 && g.approved === g.total),
    others: quiet.filter((g) => g.approved < g.total),
  };
};

export const groupLine = ({ storeName, runs, approved, withOthers, total }: ChecklistGroup): string =>
  [storeName, runs.length > 0 && `${runs.length} waiting`, withOthers > 0 && `${withOthers} with someone else`, total > 0 && `${approved} of ${total} approved`].filter(Boolean).join(' · ');
