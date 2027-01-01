import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';

export interface ViewOption<T extends string> {
  value: T;
  label: string;
  icon: LucideIcon;
}

interface ViewSwitchProps<T extends string> {
  /** Says what is switched, for a screen reader. */
  label: string;
  options: readonly ViewOption<T>[];
  value: T | null;
  onPick: (value: T) => void;
  iconOnly?: boolean;
  className?: string;
}

/** How a list is laid out or grouped: one white bar with the picked view solid. A phone leaves out the icons and shares the whole line. */
export const ViewSwitch = <T extends string>({ label, options, value, onPick, iconOnly = false, className }: ViewSwitchProps<T>) => (
  <div role="group" aria-label={label} className={cn('flex shrink-0 gap-0.5 rounded-xl bg-surface p-1', className)}>
    {options.map(({ value: key, label: name, icon: Icon }) => {
      const on = key === value;
      return (
        <button
          key={key}
          type="button"
          aria-pressed={on}
          aria-label={iconOnly ? name : undefined}
          title={iconOnly ? name : undefined}
          onClick={() => { haptic('tap'); onPick(key); }}
          className={cn(
            'flex h-11 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg text-sm font-display font-medium whitespace-nowrap outline-none transition-colors duration-150 ease-out max-sm:flex-1 sm:pointer-fine:h-9 focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]',
            iconOnly ? 'w-11 sm:pointer-fine:w-9' : 'px-3',
            on ? 'bg-primary-600 font-semibold text-white' : 'text-text-secondary hover:text-text',
          )}
        >
          <Icon aria-hidden="true" className={cn('size-4 shrink-0', !iconOnly && 'max-sm:hidden')} />
          {!iconOnly && name}
        </button>
      );
    })}
  </div>
);
