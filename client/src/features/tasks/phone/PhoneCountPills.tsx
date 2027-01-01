import { cn } from '@/lib/utils';
import { haptic } from '../../../lib/haptics';
import { useStatCountFormat } from '../../../lib/statCount';

interface PhoneCountPillsProps<K extends string> {
  label: string;
  items: readonly { key: K; label: string }[];
  counts: Record<K, number>;
  countsReady: boolean;
  active: K | null;
  /** The count that turns red when it is not zero. */
  alertKey?: K;
  onPick: (key: K) => void;
  /** Widths follow the words, for names of very different lengths. */
  fit?: boolean;
  /** Three of them in a white group, sharing its whole line. */
  inset?: boolean;
}

/** The counts over a list. A tap filters the list to that count. */
export const PhoneCountPills = <K extends string>({ label, items, counts, countsReady, active, alertKey, onPick, fit = false, inset = false }: PhoneCountPillsProps<K>) => {
  const formatCount = useStatCountFormat();
  return (
    <div role="group" aria-label={label} className={cn('gap-1.5', fit ? 'flex' : inset ? 'grid grid-cols-3' : 'grid grid-cols-4', !inset && 'sm:flex')}>
      {items.map(({ key, label: name }) => {
        const on = active === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={on}
            onClick={() => { haptic('tap'); onPick(key); }}
            className={cn('group flex min-h-11 min-w-0 sm:pointer-fine:min-h-9 cursor-pointer items-center outline-none [-webkit-tap-highlight-color:transparent]', fit && 'flex-auto', 'sm:flex-none')}
          >
            <span
              className={cn(
                'flex h-9 min-w-0 flex-1 items-center justify-center gap-1 rounded-full t-meta font-display font-medium transition-[background-color,color,scale] duration-150 ease-out group-active:scale-[0.985] group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40',
                fit && 'px-1.5',
                'sm:px-4',
                on ? 'bg-primary-600 text-white' : inset ? 'bg-coral-50 text-text-secondary dark:bg-background' : 'bg-surface text-text-secondary',
              )}
            >
              <span className="truncate">{name}</span>
              {countsReady && <b className={cn('shrink-0 font-bold tabular-nums', key === alertKey && counts[key] > 0 && !on && 'text-alert dark:text-danger')}>{formatCount(counts[key])}</b>}
            </span>
          </button>
        );
      })}
    </div>
  );
};
