import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DetailRowProps {
  label: string;
  icon: LucideIcon;
  tone: string;
  children: ReactNode;
}

/** One labelled property line in a detail sheet: icon, label, value. The label hides on desktop, where the side panel is narrow. */
export const DetailRow = ({ label, icon: Icon, tone, children }: DetailRowProps) => (
  <div className="flex min-h-14 min-w-0 items-center gap-3 py-2.5">
    <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-lg text-white', tone)} aria-hidden="true">
      <Icon className="size-4" strokeWidth={2.25} />
    </span>
    <dt className="w-20 shrink-0 t-card font-display font-semibold text-text-secondary lg:sr-only">{label}</dt>
    <dd className="flex min-w-0 flex-1 flex-wrap items-center gap-2">{children}</dd>
  </div>
);

