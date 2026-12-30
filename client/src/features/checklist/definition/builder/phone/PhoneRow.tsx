import type { ReactNode } from 'react';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhoneRowProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  alert?: boolean;
  onOpen: () => void;
}

export const PhoneRows = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col divide-y divide-border/50 overflow-hidden rounded-2xl border border-border/60 bg-surface">{children}</div>
);

/** One setting per row: a round icon, its name over what it is set to now, and a tap to change it. */
export const PhoneRow = ({ icon: Icon, label, value, alert = false, onOpen }: PhoneRowProps) => (
  <button
    type="button"
    aria-haspopup="dialog"
    onClick={onOpen}
    className="flex min-h-16 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left outline-none transition-colors duration-150 hover:bg-surface-hover/60 active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
  >
    <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-full', alert ? 'bg-danger/10 text-danger' : 'bg-primary-500/10 text-primary-700 dark:bg-primary-500/20 dark:text-primary-300')}>
      <Icon size={16} aria-hidden="true" />
    </span>
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="t-meta font-display text-text-muted">{label}</span>
      <span className={cn('line-clamp-2 break-words t-card font-display font-semibold leading-snug', alert ? 'text-danger' : 'text-text')}>{value}</span>
    </span>
    <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />
  </button>
);
