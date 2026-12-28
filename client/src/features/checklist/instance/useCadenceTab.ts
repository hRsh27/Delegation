import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import type { SlidingTabOption } from '../../../components';
import type { ChecklistCadence } from '../../../api/checklistInstances';

export type CadenceTab = 'ALL' | ChecklistCadence;

export const CADENCE_PARAM = 'cadence';
export const CADENCE_TABS: readonly SlidingTabOption<CadenceTab>[] = [
  { value: 'ALL', label: 'All' },
  { value: 'DAILY', label: 'Daily', shortLabel: 'Day' },
  { value: 'WEEKLY', label: 'Weekly', shortLabel: 'Week' },
  { value: 'MONTHLY', label: 'Monthly', shortLabel: 'Mth' },
  { value: 'QUARTERLY', label: 'Quarterly', shortLabel: 'Qtr' },
  { value: 'YEARLY', label: 'Yearly', shortLabel: 'Year' },
  { value: 'AUDIT', label: 'Audit' },
];
export const isCadenceTab = (value: string | null): value is CadenceTab => CADENCE_TABS.some((t) => t.value === value);

/** "yearly checklist" or "audit", for a sentence about the tab. */
export const cadenceNoun = (cadence: ChecklistCadence): string => (cadence === 'AUDIT' ? 'audit' : `${cadence.toLowerCase()} checklist`);

/** "2 audits" on the Audit tab, "2 checklists" on the others. */
export const countRuns = (tab: CadenceTab, count: number): string => `${count} ${tab === 'AUDIT' ? 'audit' : 'checklist'}${count === 1 ? '' : 's'}`;

const LIST_PATHS: ReadonlySet<string> = new Set(['/checklists', '/checklists/team']);
/** Whether a page address is the Audit tab, of My own or of the team. */
export const isAuditTab = ({ pathname, search }: { pathname: string; search: string }): boolean =>
  LIST_PATHS.has(pathname) && new URLSearchParams(search).get(CADENCE_PARAM) === 'AUDIT';

/** The cadence tab, kept in the URL so it survives a refresh and moving between My own and My team. */
export const useCadenceTab = (onChange?: () => void): [CadenceTab, ChecklistCadence | undefined, (next: CadenceTab) => void] => {
  const [params, setParams] = useSearchParams();
  const raw = params.get(CADENCE_PARAM);
  const tab: CadenceTab = isCadenceTab(raw) ? raw : 'ALL';
  const setTab = useCallback((next: CadenceTab) => {
    setParams((prev) => {
      const out = new URLSearchParams(prev);
      if (next === 'ALL') out.delete(CADENCE_PARAM);
      else out.set(CADENCE_PARAM, next);
      return out;
    }, { replace: true });
    onChange?.();
  }, [setParams, onChange]);
  return [tab, tab === 'ALL' ? undefined : tab, setTab];
};
