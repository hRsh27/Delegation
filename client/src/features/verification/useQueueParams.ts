import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import type { QueueTab, SortKey } from './verificationModel';

export interface QueueParams {
  /** `decided` lists what was approved and sent back before. */
  view: 'waiting' | 'decided';
  tab: QueueTab;
  /** How the checklists of a team are listed. */
  by: 'checklist' | 'day';
  sort: SortKey;
  q: string;
  team: string | null;
  store: string | null;
  person: string | null;
  problems: boolean;
  /** Only what the team head has still to decide. */
  withHead: boolean;
  open: string | null;
}

export type QueueParamsPatch = Partial<QueueParams>;

const TABS: readonly QueueTab[] = ['all', 'checklists', 'tickets', 'delegations'];
const SORTS: readonly SortKey[] = ['oldest', 'newest', 'score'];

const DEFAULTS: QueueParams = {
  view: 'waiting', tab: 'all', by: 'checklist', sort: 'oldest', q: '', team: null, store: null, person: null, problems: false, withHead: false, open: null,
};

const pick = <T extends string>(value: string | null, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

const KEYS: Record<keyof QueueParams, string> = {
  view: 'view', tab: 'tab', by: 'by', sort: 'sort', q: 'q', team: 'dept', store: 'store', person: 'person', problems: 'attn', withHead: 'hod', open: 'open',
};

export const useQueueParams = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const params = useMemo<QueueParams>(() => ({
    view: searchParams.get('view') === 'decided' ? 'decided' : 'waiting',
    tab: pick(searchParams.get('tab'), TABS, 'all'),
    by: searchParams.get('by') === 'day' ? 'day' : 'checklist',
    sort: pick(searchParams.get('sort'), SORTS, 'oldest'),
    q: searchParams.get('q') ?? '',
    team: searchParams.get('dept'),
    store: searchParams.get('store'),
    person: searchParams.get('person'),
    problems: searchParams.get('attn') === '1',
    withHead: searchParams.get('hod') === '1',
    open: searchParams.get('open'),
  }), [searchParams]);

  const patch = useCallback((change: QueueParamsPatch, options: { replace?: boolean } = {}) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const key of Object.keys(change) as (keyof QueueParams)[]) {
        const value = change[key];
        const isDefault = value === null || value === undefined || value === false || value === DEFAULTS[key];
        if (isDefault) next.delete(KEYS[key]);
        else next.set(KEYS[key], value === true ? '1' : String(value));
      }
      return next;
    }, { replace: options.replace ?? true });
  }, [setSearchParams]);

  return { params, patch };
};
