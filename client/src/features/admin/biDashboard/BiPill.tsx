import type { ReactNode } from 'react';
import { Minus, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BADGE_BASE, BadgeLabel, SOLID_GREEN, SOLID_RED } from '../../../components/iconChip';
import { formatPercent } from '../analytics/analyticsDisplay';
import { pillToneFor, type PillTone } from './biDashboardData';

/** The app's one badge style (BADGE_BASE), in the tones the dashboard needs. */
const TONE: Record<PillTone, string> = {
  good: SOLID_GREEN,
  bad: SOLID_RED,
  fair: 'border-gold/50 bg-gold/15 text-gold-deep dark:text-gold',
  neutral: 'border-border bg-surface-hover/70 text-text-secondary',
  brand: 'border-primary-500/25 bg-primary-500/10 text-primary-800 dark:bg-primary-500/15 dark:text-primary-200',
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
  <span title={title} className={cn(BADGE_BASE, 'shrink-0', (Icon || dot) && 'pl-2', TONE[tone], className)}>
    {Icon && <Icon className="size-3.5 shrink-0" strokeWidth={2.25} aria-hidden />}
    {dot && <span className="size-2 shrink-0 rounded-full" style={{ background: tone === 'good' || tone === 'bad' ? 'var(--color-white, #fff)' : dot }} aria-hidden />}
    <span className="truncate"><BadgeLabel>{children}</BadgeLabel></span>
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
