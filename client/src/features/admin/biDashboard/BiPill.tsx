import type { ReactNode } from 'react';
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatPercent } from '../analytics/analyticsDisplay';
import { pillToneFor, type PillTone } from './biDashboardData';

/** A soft badge: tinted fill with a faint inset ring in the same tone. */
const TONE: Record<PillTone, string> = {
  good: 'bg-success/10 text-success-strong ring-success/25 dark:bg-success/15 dark:text-success',
  bad: 'bg-danger/10 text-danger ring-danger/25 dark:bg-danger/15',
  neutral: 'bg-text-muted/10 text-text-secondary ring-text-muted/20',
  brand: 'bg-primary-500/10 text-primary-800 ring-primary-500/25 dark:bg-primary-500/15 dark:text-primary-200',
};

interface BiPillProps {
  tone: PillTone;
  icon?: LucideIcon;
  dot?: string;
  title?: string;
  className?: string;
  children: ReactNode;
}

export const BiPill = ({ tone, icon: Icon, dot, title, className, children }: BiPillProps) => (
  <span
    title={title}
    className={cn('inline-flex h-6 min-w-0 max-w-full shrink-0 items-center gap-1.5 rounded-md px-2 ring-1 ring-inset t-meta font-display font-semibold leading-none whitespace-nowrap tabular-nums', TONE[tone], className)}
  >
    {Icon && <Icon className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />}
    {dot && <span className="size-1.5 shrink-0 rounded-full" style={{ background: dot }} aria-hidden />}
    <span className="truncate">{children}</span>
  </span>
);

export const DeltaPill = ({ delta }: { delta: number | null }) => {
  if (delta === null) return null;
  const rounded = Math.round(Math.abs(delta) * 10) / 10;
  if (rounded === 0) return <BiPill tone="neutral" icon={Minus} title="Same as the period before">No change</BiPill>;
  const up = delta > 0;
  return (
    <BiPill tone={up ? 'good' : 'bad'} icon={up ? TrendingUp : TrendingDown} title="Compared with the period before">
      {up ? '+' : '−'}{rounded} pts
    </BiPill>
  );
};

export const ScorePill = ({ score, suffix }: { score: number | null | undefined; suffix?: string }) => (
  <BiPill tone={pillToneFor(score)}>
    {formatPercent(score)}{suffix ? ` ${suffix}` : ''}
  </BiPill>
);
