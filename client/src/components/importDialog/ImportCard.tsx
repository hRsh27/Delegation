import type { ReactNode } from 'react';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface ImportCardProps {
  id: string;
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

export const ImportCard = ({ id, title, actions, children }: ImportCardProps) => (
  <section aria-labelledby={id} className={cn(CARD_CLASS, 'flex flex-col gap-3 p-3 sm:p-4')}>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 id={id} className="t-card font-display font-bold text-text">{title}</h3>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
    {children}
  </section>
);
