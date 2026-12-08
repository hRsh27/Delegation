import { cn } from '@/lib/utils';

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

/** One compact row of count tabs: number over label on phones, label beside number from `sm` up. No icons. */
export const ChecklistStatusTabs = <K extends string>({ tabs, counts, active, onChange, label }: ChecklistStatusTabsProps<K>) => (
  <div role="group" aria-label={label} className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-surface-hover/50 p-1">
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
            'flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center rounded-lg border px-1 py-1 outline-none',
            'transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985]',
            'sm:min-h-10 sm:flex-row sm:gap-2 sm:px-3',
            on
              ? 'border-primary-500/50 bg-surface text-primary-800 dark:text-primary-100'
              : 'border-transparent text-text-secondary hover:bg-surface/70 hover:text-text',
          )}
        >
          <span className="order-2 truncate t-meta font-display font-semibold sm:order-1 sm:text-sm">{t.label}</span>
          <span className={cn('order-1 t-card font-display font-bold tabular-nums sm:order-2', on ? 'text-primary-700 dark:text-primary-200' : 'text-text')}>
            {counts[t.key]}
          </span>
        </button>
      );
    })}
  </div>
);
