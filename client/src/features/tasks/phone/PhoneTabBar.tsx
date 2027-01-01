import { useState, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { SearchField } from '../../../components';
import { UnderlineTabs, type PageTabsProps } from '../../workPage/UnderlineTabs';
import { PHONE_ICON_BUTTON_CLASS } from './phoneClasses';

export type PhoneTabs<S extends string> = PageTabsProps<S>;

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
      ) : scope && <UnderlineTabs {...scope} />}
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
