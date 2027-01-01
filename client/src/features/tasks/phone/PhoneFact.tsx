import type { ReactNode } from 'react';

/** One detail to read: its name on the left, the value on the right. Goes in a `dl`. */
export const PhoneFact = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-11 items-center justify-between gap-4 border-b border-border/50 py-2 pr-4 last:border-b-0">
    <dt className="shrink-0 text-sm text-text-muted">{label}</dt>
    <dd className="flex min-w-0 flex-wrap justify-end gap-x-2 gap-y-1.5 text-right text-sm font-medium break-words text-text">{children}</dd>
  </div>
);
