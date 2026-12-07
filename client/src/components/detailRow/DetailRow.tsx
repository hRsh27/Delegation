import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DetailRowProps {
  label: string;
  icon: LucideIcon;
  tone: string;
  children: ReactNode;
  className?: string;
}

/** One labelled property in a detail sheet: icon, small label, value under it. */
export const DetailRow = ({ label, icon: Icon, tone, children, className }: DetailRowProps) => (
  <div className={cn('grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 py-2.5', className)}>
    <span className={cn('row-span-2 flex size-8 shrink-0 items-center justify-center self-center rounded-lg text-white', tone)} aria-hidden="true">
      <Icon className="size-4" strokeWidth={2.25} />
    </span>
    <dt className="t-meta font-display font-semibold text-text-muted">{label}</dt>
    <dd className="flex min-w-0 flex-wrap items-center gap-2">{children}</dd>
  </div>
);
