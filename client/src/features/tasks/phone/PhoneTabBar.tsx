import { useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SearchField } from '../../../components';
import { haptic } from '../../../lib/haptics';
import { PHONE_ICON_BUTTON_CLASS } from './phoneClasses';

export interface PhoneTabs<S extends string> {
  value: S;
  onChange: (next: S) => void;
  tabs: readonly { value: S; label: string }[];
}

interface PhoneTabBarProps<S extends string> {
  scope?: PhoneTabs<S>;
  /** Left out on a page that has nothing to search. */
  search?: { value: string; onChange: (value: string) => void; label: string; placeholder: string };
  /** Buttons at the end of the line. */
  actions?: ReactNode;
}

/** The line under the top bar: underlined tabs, with search opening in their place. */
export const PhoneTabBar = <S extends string>({ scope, search, actions }: PhoneTabBarProps<S>) => {
  const [searching, setSearching] = useState(!!search?.value);
  const showSearch = search && (searching || !scope);

  return (
    <div className="-mx-3 flex min-h-12 items-center gap-1 border-b border-border/60 bg-surface pr-1.5 pl-4">
      {showSearch ? (
        <SearchField value={search.value} onChange={search.onChange} label={search.label} placeholder={search.placeholder} autoFocus={searching && !search.value} className="py-1.5" />
      ) : scope && (
        <div role="group" aria-label="Show" className="flex min-w-0 flex-1 gap-5 self-stretch max-[379px]:gap-3.5">
          {scope.tabs.map(({ value, label }) => {
            const on = scope.value === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                onClick={() => { haptic('tap'); scope.onChange(value); }}
                className={cn(
                  '-mb-px flex min-w-11 cursor-pointer items-center justify-center border-b-2 text-sm font-display whitespace-nowrap outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
                  on ? 'border-primary-600 font-semibold text-primary-600 dark:border-primary-300 dark:text-primary-300' : 'border-transparent font-medium text-text-muted',
                )}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
      {scope && search && (
        <button
          type="button"
          aria-label={searching ? 'Close search' : 'Search'}
          onClick={() => { if (searching) search.onChange(''); setSearching(!searching); }}
          className={PHONE_ICON_BUTTON_CLASS}
        >
          {searching ? <X size={18} aria-hidden="true" /> : <Search size={18} aria-hidden="true" />}
        </button>
      )}
      {actions}
    </div>
  );
};
