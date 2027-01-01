import type { ReactNode } from 'react';
import type { QuickFilterCounts, QuickFilterKey } from '../TaskQuickStats';
import { PhoneCountPills } from './PhoneCountPills';
import { PhoneTabBar, type PhoneTabs } from './PhoneTabBar';

const COUNTS: { key: QuickFilterKey; label: string }[] = [
  { key: 'pending', label: 'Pending' },
  { key: 'delayed', label: 'Late' },
  { key: 'due', label: 'On time' },
  { key: 'completed', label: 'Done' },
];

interface PhoneListToolbarProps<S extends string> {
  /** What the list holds, such as "delegations". */
  noun: string;
  scope?: PhoneTabs<S>;
  search: string;
  onSearch: (value: string) => void;
  /** The filter button and the floating create button. */
  actions: ReactNode;
  /** Sits under the tabs, such as a person picker. */
  extra?: ReactNode;
  counts: QuickFilterCounts;
  countsReady: boolean;
  quickFilter: QuickFilterKey | null;
  onQuickFilter: (key: QuickFilterKey) => void;
}

/** Whose work, search and filter in one line, with the four counts under it. A count filters the list. */
export const PhoneListToolbar = <S extends string>({ noun, scope, search, onSearch, actions, extra, counts, countsReady, quickFilter, onQuickFilter }: PhoneListToolbarProps<S>) => (
  <div className="flex flex-col gap-3">
    <PhoneTabBar
      scope={scope}
      search={{ value: search, onChange: onSearch, label: `Search ${noun} by title or description`, placeholder: `Search ${noun}` }}
      actions={actions}
    />
    {extra}
    <PhoneCountPills label={`Number of ${noun}`} items={COUNTS} counts={counts} countsReady={countsReady} active={quickFilter} alertKey="delayed" onPick={onQuickFilter} />
  </div>
);
