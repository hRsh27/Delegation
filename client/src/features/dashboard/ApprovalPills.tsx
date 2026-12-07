import { memo } from 'react';
import { cn } from '@/lib/utils';
import { StatLink } from './StatLink';
import type { BoardApprovalPart } from './boardTypes';

interface ApprovalPillsProps {
  parts: readonly BoardApprovalPart[];
  missing?: boolean;
  tone?: 'light' | 'dark';
  /** From sm up, three equal small tiles in one row (short label over count). Phones keep one row of round chips. */
  stacked?: boolean;
}

const PILL = {
  light: 'bg-surface-hover text-text-secondary',
  dark: 'bg-white/10 text-white/80',
} as const;

const LINK = {
  light: 'hover:bg-border/70 focus-visible:ring-primary-500/50',
  dark: 'hover:bg-white/20 focus-visible:ring-white/60',
} as const;

const ApprovalPillsComponent = ({ parts, missing = false, tone = 'light', stacked = false }: ApprovalPillsProps) => (
  <span className={stacked ? 'flex flex-wrap items-center gap-2 sm:grid sm:grid-cols-3 sm:gap-1' : 'flex flex-wrap items-center gap-1'}>
    {parts.map((p) => {
      const shownValue = missing ? '-' : p.value;
      const content = (
        <>
          <span className="max-w-full truncate">{p.short ?? p.label}</span>
          <span className={cn('font-bold tabular-nums', tone === 'light' && !missing && p.value > 0 && 'text-text')}>{shownValue}</span>
        </>
      );
      const base = cn(
        'min-h-11 min-w-0 items-center gap-1 rounded-md px-1.5 py-0.5 t-meta font-medium leading-none sm:min-h-6',
        stacked
          ? 'inline-flex max-sm:gap-2 max-sm:rounded-full max-sm:px-3.5 max-sm:t-card max-sm:font-semibold sm:flex-col sm:justify-center sm:gap-0.5 sm:rounded-lg sm:px-1 sm:py-1.5 sm:text-center sm:text-xs'
          : 'inline-flex',
        PILL[tone],
      );
      return p.href ? (
        <StatLink
          key={p.key}
          to={p.href}
          title={p.label}
          aria-label={`${p.label}: ${missing ? 'could not load' : p.value}. Open`}
          className={cn(base, 'relative z-10 outline-none transition-colors duration-150 focus-visible:ring-2', LINK[tone])}
        >
          {content}
        </StatLink>
      ) : (
        <span key={p.key} title={p.label} className={base} aria-hidden="true">{content}</span>
      );
    })}
  </span>
);

export const ApprovalPills = memo(ApprovalPillsComponent);
