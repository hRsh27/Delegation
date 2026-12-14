import type { ReactNode } from 'react';
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatPercent } from '../analytics/analyticsDisplay';
import { pillToneFor, type PillTone } from './biDashboardData';

/** The same pill as the Audit Log and state chips: tinted fill, matching border, bold label. */
const TONE: Record<PillTone, string> = {
  good: 'border-success/40 bg-success/10 text-success-strong dark:text-success',
  bad: 'border-danger/40 bg-danger/10 text-danger',
  neutral: 'border-text-muted/35 bg-text-muted/10 text-text-secondary',
  brand: 'border-primary-500/30 bg-primary-500/10 text-primary-800 dark:bg-primary-500/15 dark:text-primary-200',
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
    className={cn('inline-flex h-6 min-w-0 max-w-full shrink-0 items-center gap-1 rounded-full border px-2 t-meta font-display font-bold leading-none whitespace-nowrap tabular-nums', TONE[tone], className)}
  >
    {Icon && <Icon className="size-3.5 shrink-0" strokeWidth={2.5} aria-hidden />}
    {dot && <span className="size-2 shrink-0 rounded-full" style={{ background: dot }} aria-hidden />}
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
