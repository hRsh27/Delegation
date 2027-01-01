import { Fragment, memo, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Check, Search, SearchX, X } from 'lucide-react';
import { buildSearchIndex, filterOptions, matchedKeyword, searchTerms } from './optionFilter';
import { highlightTerms } from './highlightTerms';
import { cn } from '@/lib/utils';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { PICKER_SHEET_QUERY } from '../dateTime/calendarCore';

export interface ListOption {
  value: string;
  label: string;
  hint?: string;
  /** A quiet word after the name, such as "Main person". */
  note?: string;
  group?: string;
  keywords?: readonly string[];
  lead?: ReactNode;
  /** Sits inside the row above it: this shorter name is shown, set in, until a search takes the rows apart. */
  nestedLabel?: string;
}

export interface ListAction {
  key: string;
  /** Given what is typed, it can offer to create exactly that. Nothing returned hides the row. */
  label: string | ((query: string) => string | null);
  icon?: LucideIcon;
  onSelect: (query: string) => void;
  tone?: 'default' | 'primary';
}

interface OptionListProps {
  options: ListOption[];
  selected: readonly string[];
  onToggle: (value: string) => void;
  multiple?: boolean;
  /** Left out, the search box shows once the list is long enough to need it. */
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  isLoading?: boolean;
  label?: string;
  /** Rows above the options, scrolling with them. */
  topActions?: ListAction[];
  /** Tall rows split by hairlines with a tick on the chosen ones. Left out, a phone sheet has them and a list beside its field does not. */
  lined?: boolean;
  /** Rows under the options, always in view. */
  actions?: ListAction[];
}

const MAX_ROWS = 80;
/** Drawn as the list opens. The rest follow right after, so a long list opens as fast as a short one. */
const FIRST_ROWS = 20;
const SEARCH_THRESHOLD = 7;
const TYPEAHEAD_MS = 600;

const MARK_CLASS = 'rounded-[3px] bg-primary-500/20 px-0.5 font-bold text-primary-800 dark:bg-primary-400/25 dark:text-primary-100';
const ROW_CLASS = 'flex w-full min-h-11 items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm font-display leading-snug cursor-pointer outline-none select-none [-webkit-tap-highlight-color:transparent] pointer-fine:min-h-10';

const LINED_ROW_CLASS = 'min-h-14 gap-3 rounded-none border-b border-border/50 px-0 pr-4 text-base';

const ActionRow = ({ action, query, lined }: { action: ListAction; query: string; lined: boolean }) => {
  const label = typeof action.label === 'function' ? action.label(query) : action.label;
  if (!label) return null;
  const Icon = action.icon;
  return (
    <button
      type="button"
      onClick={() => action.onSelect(query)}
      className={cn(
        ROW_CLASS,
        'font-semibold transition-colors duration-100 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40',
        action.tone === 'primary'
          ? 'text-primary-700 dark:text-primary-300 hover:bg-primary-500/10 active:bg-primary-500/10'
          : 'text-text-muted hover:bg-surface-hover active:bg-surface-hover',
        lined && 'min-h-12 rounded-none px-0 text-base font-medium',
      )}
    >
      {Icon && <Icon className="size-4 shrink-0" aria-hidden />}
      <span className="min-w-0 line-clamp-2 break-words">{label}</span>
    </button>
  );
};

interface OptionRowProps {
  id: string;
  index: number;
  option: ListOption;
  terms: readonly string[];
  active: boolean;
  selected: boolean;
  multiple: boolean;
  lined: boolean;
}

/** Holds no handlers of its own: the list answers for every row, so moving through it redraws two rows, not all of them. */
const OptionRow = memo(({ id, index, option, terms, active, selected, multiple, lined }: OptionRowProps) => {
  const via = matchedKeyword(option, terms);
  const nested = terms.length === 0 && option.nestedLabel;
  return (
    <li
      id={id}
      role="option"
      aria-selected={selected}
      aria-label={nested ? option.label : undefined}
      data-index={index}
      data-active={active || undefined}
      className={cn(
        ROW_CLASS,
        'scroll-mt-9 font-medium active:bg-surface-hover',
        selected ? 'bg-primary-500/10 font-semibold text-primary-800 dark:text-primary-200' : 'text-text pointer-fine:data-active:bg-surface-hover',
        selected && 'pointer-fine:data-active:bg-primary-500/18',
        !option.value && !selected && 'text-text-muted',
        lined && LINED_ROW_CLASS,
        lined && (selected ? 'bg-transparent text-text dark:text-text' : 'font-normal'),
      )}
    >
      {nested && <span aria-hidden className="ml-3 h-3 w-2.5 shrink-0 self-start mt-2 rounded-bl-md border-b border-l border-border-hover" />}
      {option.lead}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="line-clamp-2 break-words">{nested || highlightTerms(option.label, terms, MARK_CLASS)}{option.note && <span className="ml-2 t-meta font-medium text-text-muted">{option.note}</span>}</span>
        {option.hint && <span className="line-clamp-1 break-words t-meta font-medium text-text-secondary">{option.hint}</span>}
        {via && <span className="line-clamp-1 break-words t-meta font-normal text-text-muted">has {highlightTerms(via, terms, MARK_CLASS)}</span>}
      </span>
      {multiple && !lined ? (
        <span
          aria-hidden
          className={cn(
            'flex size-5 shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-100',
            selected ? 'border-primary-600 bg-primary-600 text-white' : 'border-border-hover text-transparent',
          )}
        >
          <Check size={14} />
        </span>
      ) : (
        selected && <Check className={cn('shrink-0 text-primary-600 dark:text-primary-300', lined ? 'size-5' : 'size-4')} aria-hidden />
      )}
    </li>
  );
});
OptionRow.displayName = 'OptionRow';

/**
 * The one list behind every dropdown. The search box and the actions stay put; only the options scroll. It needs a parent
 * that is a bounded flex column, which `PickerShell list` is.
 */
export const OptionList = ({
  options, selected, onToggle, multiple = false, searchable, searchPlaceholder = 'Search…', emptyText = 'No options', isLoading = false, label, actions, topActions, lined: linedProp,
}: OptionListProps) => {
  const asSheet = useMediaQuery(PICKER_SHEET_QUERY);
  const lined = linedProp ?? asSheet;
  const listId = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(() => (multiple ? 0 : Math.max(0, options.findIndex((o) => selected.includes(o.value)))));
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: '', at: 0 });

  const showSearch = searchable ?? options.length > SEARCH_THRESHOLD;
  const needle = query.trim();
  const terms = useMemo(() => searchTerms(query), [query]);
  const index = useMemo(() => buildSearchIndex(options), [options]);
  const filtered = useMemo(() => filterOptions(options, query, index), [options, query, index]);
  const chosen = useMemo(() => new Set(selected), [selected]);
  // The option already picked is drawn from the start, however far down it is.
  const [firstRows] = useState(() => Math.max(FIRST_ROWS, active + FIRST_ROWS / 2));
  const mostRows = Math.max(MAX_ROWS, firstRows);
  const limit = useDeferredValue(mostRows, firstRows);
  const shown = useMemo(() => (filtered.length > limit ? filtered.slice(0, limit) : filtered), [filtered, limit]);
  const hidden = Math.max(0, filtered.length - mostRows);
  const current = Math.min(active, Math.max(shown.length - 1, 0));
  const rowId = (i: number) => `${listId}-${i}`;

  // Opens on the option already picked. Looked at again a frame later, once the popup has settled on its height.
  useLayoutEffect(() => {
    const showPicked = () => {
      const row = listRef.current?.querySelector<HTMLElement>('[aria-selected="true"][data-active]');
      const box = scrollerRef.current;
      if (row && box) box.scrollTop = row.offsetTop - (box.clientHeight - row.offsetHeight) / 2;
    };
    showPicked();
    const frame = requestAnimationFrame(showPicked);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    // A finger opens the list to look first; the keyboard would hide half of it.
    if (window.matchMedia('(pointer: coarse)').matches) return;
    (showSearch ? searchRef.current : listRef.current)?.focus({ preventScroll: true });
  }, [showSearch]);

  const moveTo = (next: number) => {
    const i = Math.max(0, Math.min(next, shown.length - 1));
    setActive(i);
    document.getElementById(rowId(i))?.scrollIntoView({ block: 'nearest' });
  };

  const search = (text: string) => {
    setQuery(text);
    setActive(0);
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const inSearch = e.currentTarget === searchRef.current;
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'ArrowDown') moveTo(current + 1);
    else if (e.key === 'ArrowUp') moveTo(current - 1);
    else if (e.key === 'Home' && !needle) moveTo(0);
    else if (e.key === 'End' && !needle) moveTo(shown.length - 1);
    else if (e.key === 'Enter' || (e.key === ' ' && !inSearch)) {
      const option = shown[current];
      if (option) onToggle(option.value);
      else if (needle) actions?.[0]?.onSelect(needle);
    } else if (!inSearch && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      // With no search box, typing jumps to the option that starts that way.
      const now = e.timeStamp;
      typed.current = { text: now - typed.current.at < TYPEAHEAD_MS ? typed.current.text + e.key.toLowerCase() : e.key.toLowerCase(), at: now };
      const hit = shown.findIndex((o) => o.label.toLowerCase().startsWith(typed.current.text));
      if (hit >= 0) moveTo(hit);
    } else return;
    e.preventDefault();
  };

  const indexAt = (e: MouseEvent<HTMLElement>) => {
    const row = (e.target as HTMLElement).closest<HTMLElement>('[data-index]');
    return row ? Number(row.dataset.index) : -1;
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-1.5">
      {showSearch && (
        <div className="relative shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-light" aria-hidden />
          <input
            ref={searchRef}
            type="text"
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={shown.length ? rowId(current) : undefined}
            aria-label={searchPlaceholder.replace(/[….]+$/, '')}
            value={query}
            onChange={(e) => search(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={searchPlaceholder}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            className={cn('field-box pl-9 pr-10 shadow-none!', lined ? 'border-transparent! bg-coral-50 dark:bg-background' : 'border-border!')}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear the search"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { search(''); searchRef.current?.focus(); }}
              className="absolute right-0 top-0 flex h-full w-10 cursor-pointer items-center justify-center rounded-lg text-text-light outline-none transition-colors duration-150 hover:text-text focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
      )}

      <div ref={scrollerRef} className={cn('relative min-h-0 flex-1 overflow-y-auto overscroll-contain custom-scrollbar', lined && '-mr-5')}>
        {!needle && topActions?.map((a) => <ActionRow key={a.key} action={a} query={needle} lined={lined} />)}
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={showSearch ? undefined : -1}
          aria-label={label}
          aria-busy={isLoading || undefined}
          aria-multiselectable={multiple || undefined}
          aria-activedescendant={!showSearch && shown.length ? rowId(current) : undefined}
          onKeyDown={showSearch ? undefined : onKeyDown}
          // Pressing a row keeps the cursor in the search box, so the arrows and typing go on working.
          onMouseDown={(e) => { if (showSearch) e.preventDefault(); }}
          onMouseMove={(e) => { const i = indexAt(e); if (i >= 0 && i !== current) setActive(i); }}
          onClick={(e) => { const option = shown[indexAt(e)]; if (option) onToggle(option.value); }}
          className={cn('flex flex-col outline-none', !lined && 'gap-0.5')}
        >
          {isLoading ? (
            <li className="px-3 py-3 text-sm font-display text-text-muted">Loading…</li>
          ) : shown.length === 0 ? (
            <li className="flex items-center gap-2 px-3 py-3 text-sm font-display text-text-muted">
              <SearchX className="size-4 shrink-0 text-text-light" aria-hidden />
              <span className="min-w-0 line-clamp-2 break-words">{needle ? `No match for "${needle}"` : emptyText}</span>
            </li>
          ) : (
            shown.map((option, i) => (
              <Fragment key={option.value || '__empty__'}>
                {option.group && option.group !== shown[i - 1]?.group && (
                  <li role="presentation" className={cn('sticky top-0 z-10 bg-surface pb-1 pt-2 t-meta font-display font-bold text-text-muted', !lined && 'px-3')}>{option.group}</li>
                )}
                <OptionRow id={rowId(i)} index={i} option={option} terms={terms} active={i === current} selected={chosen.has(option.value)} multiple={multiple} lined={lined} />
              </Fragment>
            ))
          )}
          {hidden > 0 && <li aria-hidden className="px-3 py-2 text-center t-meta font-display text-text-muted">{hidden} more. Type to narrow the list.</li>}
        </ul>
      </div>

      {actions && actions.length > 0 && (
        <div className={cn('shrink-0 empty:hidden', !lined && 'border-t border-border/60 pt-1.5')}>
          {actions.map((a) => <ActionRow key={a.key} action={a} query={needle} lined={lined} />)}
        </div>
      )}
    </div>
  );
};
