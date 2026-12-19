import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

const WITH_UNIT = /^([+\-−]?[\d.,]+)\s?([^\d\s].*)$/;

/** A headline number with its unit (%, h, days, K) set smaller and quieter, so the figure itself reads first. */
export const BiNumber = ({ value, tone, className }: { value: string; tone?: string; className?: string }) => {
  const match = WITH_UNIT.exec(value);
  return (
    <span className={cn('inline-flex items-baseline gap-0.5 t-figure font-figure font-bold leading-none tracking-tight tabular-nums', tone ?? 'text-text', className)}>
      {match ? (
        <>
          {match[1]}
          <span className="t-card font-semibold opacity-60">{match[2]}</span>
        </>
      ) : value}
    </span>
  );
};

interface BiFigureProps {
  label: string;
  value: string;
  tone?: string;
  badge?: ReactNode;
  note?: string;
}

/** A small tinted tile: label, big number, then a badge or a quiet note. */
export const BiFigure = ({ label, value, tone, badge, note }: BiFigureProps) => (
  <div className="flex min-w-0 flex-col gap-2 rounded-xl bg-surface-hover/70 p-3 max-[359px]:p-2.5">
    <span className="t-meta font-display font-semibold text-text-secondary">{label}</span>
    <BiNumber value={value} tone={tone} />
    {badge && <div className="flex flex-wrap gap-1.5 max-[359px]:[&_svg]:hidden">{badge}</div>}
    {!badge && note && <span className="t-meta line-clamp-1 text-text-muted">{note}</span>}
  </div>
);
