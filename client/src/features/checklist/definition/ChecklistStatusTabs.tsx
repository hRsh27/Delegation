import { cn } from '@/lib/utils';
import { TOGGLE_OFF, TOGGLE_ON, TOGGLE_TRACK, TogglePill } from '../../../components/slidingTabs/toggleStyle';
import { useId } from 'react';

export interface StatusTab<K extends string> {
  key: K;
  label: string;
  help: string;
}

interface ChecklistStatusTabsProps<K extends string> {
  tabs: readonly StatusTab<K>[];
  counts: Record<K, number>;
  active: K;
  onChange: (key: K) => void;
  label: string;
}

/** One pill-shaped row of tabs, each with its count. Fills the row on phones. */
export const ChecklistStatusTabs = <K extends string>({ tabs, counts, active, onChange, label }: ChecklistStatusTabsProps<K>) => {
  const groupId = useId();
  return (
    <div role="group" aria-label={label} className={cn(TOGGLE_TRACK, 'grid w-full grid-cols-4 gap-0 sm:inline-flex sm:w-auto')}>
      {tabs.map((t) => {
        const on = t.key === active;
        return (
          <button
            key={t.key}
            type="button"
            aria-pressed={on}
            title={t.help}
            onClick={() => onChange(t.key)}
            className={cn(
              'relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-full px-1 t-meta font-display font-semibold outline-none',
              'transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985] sm:min-h-9 sm:px-4 pointer-coarse:min-h-11',
              on ? TOGGLE_ON : TOGGLE_OFF,
            )}
          >
            {on && <TogglePill id={`${groupId}-pill`} />}
            <span className="relative flex items-center gap-1 sm:gap-1.5">
              {t.label}
              <span className={cn('tabular-nums', on ? 'font-bold text-primary-700 dark:text-primary-300' : 'font-medium')}>{counts[t.key]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
};
