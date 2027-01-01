import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';

export interface PageTabsProps<S extends string> {
  value: S;
  onChange: (next: S) => void;
  tabs: readonly { value: S; label: string; count?: number }[];
}

/** Plain underlined tabs, for the white line at the top of a page. */
export const UnderlineTabs = <S extends string>({ value: current, onChange, tabs }: PageTabsProps<S>) => (
  <div role="group" aria-label="Show" className="flex min-w-0 gap-5 self-stretch max-sm:flex-1 max-[379px]:gap-3.5">
    {tabs.map(({ value, label, count }) => {
      const on = current === value;
      return (
        <button
          key={value}
          type="button"
          aria-pressed={on}
          onClick={() => { haptic('tap'); onChange(value); }}
          className={cn(
            '-mb-px flex min-w-11 cursor-pointer items-center justify-center gap-1.5 border-b-2 text-sm font-display whitespace-nowrap outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
            on ? 'border-primary-600 font-semibold text-primary-600 dark:border-primary-300 dark:text-primary-300' : 'border-transparent font-medium text-text-muted hover:text-text',
          )}
        >
          {label}
          {count !== undefined && <span className="font-semibold tabular-nums">{count}</span>}
        </button>
      );
    })}
  </div>
);
