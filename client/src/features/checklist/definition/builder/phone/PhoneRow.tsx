import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhoneRowProps {
  label: string;
  value: ReactNode;
  alert?: boolean;
  onOpen: () => void;
}

export const PhoneRows = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col divide-y divide-border/60 border-y border-border/60">{children}</div>
);

/** One setting per row: its name, what it is set to now, and a tap to change it. */
export const PhoneRow = ({ label, value, alert = false, onOpen }: PhoneRowProps) => (
  <button
    type="button"
    aria-haspopup="dialog"
    onClick={onOpen}
    className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 text-left outline-none transition-colors duration-150 hover:bg-surface-hover/60 active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
  >
    <span className="w-24 shrink-0 text-sm font-display font-semibold text-text">{label}</span>
    <span className={cn('line-clamp-2 min-w-0 flex-1 break-words text-right text-sm', alert ? 'font-semibold text-danger' : 'text-text-secondary')}>{value}</span>
    <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />
  </button>
);
