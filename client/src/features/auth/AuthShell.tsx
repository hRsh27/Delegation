import type { ReactNode } from 'react';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface AuthShellProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}

export const AuthShell = ({ title, subtitle, children }: AuthShellProps) => (
  <section aria-labelledby="auth-title" className={cn(CARD_CLASS, 'mx-auto flex w-full max-w-sm flex-col gap-5 p-5 sm:p-7')}>
    <header className="flex flex-col gap-1">
      <h1 id="auth-title" className="t-title font-display font-bold text-text">{title}</h1>
      {subtitle && <p className="text-sm text-text-secondary">{subtitle}</p>}
    </header>
    {children}
  </section>
);
