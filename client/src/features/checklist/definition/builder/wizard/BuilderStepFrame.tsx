import { useEffect, useRef, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEmbeddedBuilder } from '../embeddedBuilder';

interface BuilderStepFrameProps {
  stepIndex: number;
  stepCount: number;
  icon: LucideIcon;
  title: string;
  description: string;
  children: ReactNode;
}

export const BuilderStepFrame = ({ stepIndex, stepCount, icon: Icon, title, description, children }: BuilderStepFrameProps) => {
  const embedded = useEmbeddedBuilder();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const active = document.activeElement;
    if (!active || active === document.body || frameRef.current?.contains(active)) return;
    headingRef.current?.focus();
  }, [stepIndex]);

  return (
    <div ref={frameRef} className="flex flex-col gap-4 sm:gap-5">
      <header className={cn('sr-only', !embedded && 'lg:not-sr-only lg:flex lg:items-center lg:gap-3')}>
        <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-sky-brand/10 text-sky-brand-text lg:flex" aria-hidden="true">
          <Icon size={20} strokeWidth={2.25} />
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="t-meta font-display font-semibold tabular-nums text-text-muted">Step {stepIndex + 1} of {stepCount}</span>
          <h2 ref={headingRef} tabIndex={-1} className="t-section font-display font-bold text-text outline-none">{title}</h2>
          <p className="text-sm font-display text-text-muted">{description}</p>
        </span>
      </header>
      {children}
    </div>
  );
};
