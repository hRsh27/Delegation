import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BADGE_BASE, BadgeLabel, SOLID_GREEN, SOLID_RED } from '../iconChip';

export type PillTone = 'neutral' | 'primary' | 'info' | 'success' | 'danger' | 'violet';

const TONE: Record<PillTone, { box: string; dot: string }> = {
  neutral: { box: 'border-border bg-surface-hover/70 text-text-secondary', dot: 'bg-text-muted' },
  primary: { box: 'border-primary-500/25 bg-primary-500/10 text-primary-800 dark:bg-primary-500/15 dark:text-primary-200', dot: 'bg-primary-600 dark:bg-primary-400' },
  info: { box: 'border-vivid-sky/25 bg-vivid-sky/10 text-vivid-sky-text', dot: 'bg-vivid-sky' },
  success: { box: SOLID_GREEN, dot: 'bg-white' },
  danger: { box: SOLID_RED, dot: 'bg-white' },
  violet: { box: 'border-coral-500/25 bg-coral-500/10 text-coral-600 dark:text-coral-300', dot: 'bg-coral-500' },
};

interface PillProps {
  tone?: PillTone;
  icon?: LucideIcon;
  dot?: boolean;
  solid?: boolean;
  children: ReactNode;
  className?: string;
  title?: string;
}

export const Pill = ({ tone = 'neutral', icon: Icon, dot = false, solid = false, children, className, title }: PillProps) => {
  const look = TONE[tone];
  return (
    <span
      title={title}
      className={cn(
        BADGE_BASE,
        'shrink-0',
        (dot || Icon) && 'pl-2',
        look.box,
        solid && 'border-transparent',
        className,
      )}
    >
      {dot && !Icon && <span className={cn('size-2 shrink-0 rounded-full', look.dot)} aria-hidden="true" />}
      {Icon && <Icon className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden="true" />}
      <span className="min-w-0 truncate"><BadgeLabel>{children}</BadgeLabel></span>
    </span>
  );
};
