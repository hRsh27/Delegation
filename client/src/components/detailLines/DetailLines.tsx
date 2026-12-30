import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { avatarColorClass } from '../../lib/avatarColors';
import { getInitials } from '../../lib/getInitials';
import { DETAIL_LINE_VALUE } from './detailLineClass';

/** The facts of a delegation or a ticket, as a short list to read. */
export const DetailLines = ({ children }: { children: ReactNode }) => (
  <dl className="flex flex-col max-lg:rounded-xl max-lg:border max-lg:border-border/60 max-lg:px-3">{children}</dl>
);

export const DetailLine = ({ label, icon: Icon, children }: { label: string; icon: LucideIcon; children: ReactNode }) => (
  <div className="flex min-h-10 items-center justify-between gap-4 border-b border-border/50 py-1.5 last:border-b-0">
    <dt className="flex shrink-0 items-center gap-2 t-meta text-text-muted">
      <Icon className="size-4" aria-hidden="true" />
      {label}
    </dt>
    <dd className="flex min-w-0 flex-wrap items-center justify-end gap-x-2 gap-y-1.5 text-right">{children}</dd>
  </div>
);

export const DetailPerson = ({ name }: { name: string }) => (
  <span className="inline-flex min-w-0 items-center gap-1.5">
    <span className={cn('flex size-6 shrink-0 items-center justify-center rounded-full t-meta font-bold text-white', avatarColorClass(name))} aria-hidden="true">
      {getInitials(name).slice(0, 1)}
    </span>
    <span className={DETAIL_LINE_VALUE}>{name}</span>
  </span>
);

export const DetailField = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-1.5">
    <p className="t-label">{label}</p>
    {children}
  </div>
);
