import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FormAction {
  label: string;
  icon?: LucideIcon;
  onClick: () => void;
  disabled?: boolean;
}

/** The last row of a `FormGroup`: one or two things to do with the rows above it, sharing the width. */
export const FormActions = ({ actions }: { actions: readonly FormAction[] }) => (
  <div className={cn('grid p-0 divide-x divide-border/60', actions.length > 1 && 'grid-cols-2')}>
    {actions.map(({ label, icon: Icon, onClick, disabled }) => (
      <button
        key={label}
        type="button"
        onClick={onClick}
        disabled={disabled}
        className="flex min-h-12 min-w-0 cursor-pointer items-center justify-center gap-2 px-3 text-sm font-semibold text-primary-700 outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 pointer-fine:hover:bg-surface-hover/60 dark:text-primary-300"
      >
        {Icon && <Icon size={16} className="shrink-0" aria-hidden="true" />}
        {label}
      </button>
    ))}
  </div>
);
