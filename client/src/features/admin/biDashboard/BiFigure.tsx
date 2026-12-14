import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface BiFigureProps {
  label: string;
  value: string;
  tone?: string;
  badge?: ReactNode;
  note?: string;
}

/** A small tinted tile: label, big number, then a pill or a quiet note. */
export const BiFigure = ({ label, value, tone, badge, note }: BiFigureProps) => (
  <div className="flex min-w-0 flex-col gap-1.5 rounded-xl bg-surface-hover/70 p-3 max-[359px]:p-2.5">
    <span className="t-meta font-display font-semibold text-text-secondary">{label}</span>
    <span className={cn('t-stat tabular-nums', tone ?? 'text-text')}>{value}</span>
    {badge && <div className="flex flex-wrap gap-1.5 max-[359px]:[&_svg]:hidden">{badge}</div>}
    {!badge && note && <span className="t-meta line-clamp-1 text-text-muted">{note}</span>}
  </div>
);
