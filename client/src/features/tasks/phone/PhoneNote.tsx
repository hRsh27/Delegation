import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** One thing to know before going on: a heading and a sentence in a quiet box. */
export const PhoneNote = ({ title, danger = false, children }: { title: string; danger?: boolean; children?: ReactNode }) => (
  <div role="status" className="flex flex-col gap-1 rounded-xl border border-border/60 bg-surface-hover/40 px-3 py-2.5 t-meta leading-relaxed">
    <p className={cn('font-display font-semibold', danger ? 'text-alert dark:text-danger' : 'text-text')}>{title}</p>
    {children && <p className="whitespace-pre-wrap break-words text-text-secondary">{children}</p>}
  </div>
);
