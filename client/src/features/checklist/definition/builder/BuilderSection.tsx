import type { ReactNode } from 'react';

interface BuilderSectionProps {
  title: string;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}

// Title (and, from `sm` up, a one-line hint) over the body. Text only: no icon tile.
export const BuilderSection = ({ title, hint, aside, children }: BuilderSectionProps) => (
  <section aria-label={title} className="flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-surface">
    <header className="flex min-h-11 items-center justify-between gap-3 border-b border-border/60 bg-surface-hover/50 px-3 py-2 sm:px-5 sm:py-3">
      <span className="flex min-w-0 flex-col">
        <span className="t-card font-display font-bold text-text">{title}</span>
        {hint && <span className="hidden t-meta text-text-muted sm:block">{hint}</span>}
      </span>
      {aside}
    </header>
    <div className="flex flex-col gap-3 p-3 sm:gap-4 sm:p-5">{children}</div>
  </section>
);

export const BuilderField = ({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) => (
  <div className="flex min-w-0 flex-col gap-1.5">
    <span className="t-meta font-display font-semibold text-text-secondary">{label}</span>
    {children}
    {hint && <span className="t-meta font-display font-medium text-primary-700 dark:text-primary-300">{hint}</span>}
  </div>
);
