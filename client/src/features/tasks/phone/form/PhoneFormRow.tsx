import type { ComponentProps, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/** A white group on the tinted page, its rows split by hairlines. */
export const PhoneFormGroup = ({ children, className }: { children: ReactNode; className?: string }) => (
  <div className={cn('flex flex-col divide-y divide-border/50 overflow-clip rounded-2xl bg-surface pl-4 empty:hidden', className)}>{children}</div>
);

interface PhoneFormRowProps extends Omit<ComponentProps<'button'>, 'value'> {
  label: string;
  /** What is chosen now. Left out, the row shows the placeholder. */
  value?: ReactNode;
  placeholder?: string;
}

/** One detail of a delegation: its name, what is chosen, and a tap that opens the choices from the bottom. */
export const PhoneFormRow = ({ label, value, placeholder = 'Choose', className, ...props }: PhoneFormRowProps) => (
  <button
    type="button"
    className={cn(
      'flex min-h-13 w-full cursor-pointer items-center gap-3 py-2 pr-3 text-left text-sm outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 disabled:cursor-not-allowed [-webkit-tap-highlight-color:transparent]',
      className,
    )}
    {...props}
  >
    <span className="shrink-0 text-text-muted">{label}</span>
    <span className={cn('flex min-w-0 flex-1 items-center justify-end gap-2 text-right', value ? 'font-medium text-text' : 'text-text-light')}>{value || placeholder}</span>
    {!props.disabled && <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />}
  </button>
);
