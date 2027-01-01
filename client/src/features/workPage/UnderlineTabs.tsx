import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';

export interface PageTabsProps<S extends string> {
  value: S;
  onChange: (next: S) => void;
  tabs: readonly { value: S; label: string; count?: number; icon?: LucideIcon }[];
  /** Read out as the name of the group. */
  label?: string;
  /** The tabs share the whole line. */
  fill?: boolean;
}

/** Plain underlined tabs, for the white line at the top of a page. */
export const UnderlineTabs = <S extends string>({ value: current, onChange, tabs, label: name = 'Show', fill = false }: PageTabsProps<S>) => (
  <div role="group" aria-label={name} className={cn('flex min-w-0 self-stretch', fill ? 'flex-1' : 'gap-5 max-sm:flex-1 max-[379px]:gap-3.5')}>
    {tabs.map(({ value, label, count, icon: Icon }) => {
      const on = current === value;
      return (
        <button
          key={value}
          type="button"
          aria-pressed={on}
          onClick={() => { haptic('tap'); onChange(value); }}
          className={cn(
            '-mb-px flex min-w-11 cursor-pointer items-center justify-center gap-1.5 border-b-2 text-sm font-display whitespace-nowrap outline-none transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
            fill && 'flex-1',
            on ? 'border-primary-600 font-semibold text-primary-600 dark:border-primary-300 dark:text-primary-300' : 'border-transparent font-medium text-text-muted hover:text-text',
          )}
        >
          {Icon && <Icon className="size-4 shrink-0" aria-hidden="true" />}
          {label}
          {count !== undefined && <span className="font-semibold tabular-nums">{count}</span>}
        </button>
      );
    })}
  </div>
);
