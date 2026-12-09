import { useContext, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, ClipboardCheck, ClipboardList, TicketCheck, Trophy, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CountUp, IconChip, Skeleton } from '../../../components';
import type { ExplorerBlock, ExplorerRow } from '../../../api/scores';
import { OrgScoresContext, scoresHref, type ScoreKind } from './orgScoreData';
import { rateTone } from '../../dashboard/dashboardDisplay';
import { ToneChip } from '../../dashboard/ToneChip';

export const ScorePill = ({ kind, id, name }: { kind: ScoreKind; id: string; name: string }) => {
  const ctx = useContext(OrgScoresContext);
  if (!ctx) return null;
  const map = ctx[kind];
  const row = map?.get(id);
  const overall = row?.overall ?? null;
  const tone = overall === null ? 'neutral' : rateTone(overall, row?.totalDue ?? 0);
  return (
    <Link
      viewTransition
      to={scoresHref(kind, id, name, ctx.from, ctx.to)}
      onClick={(e) => e.stopPropagation()}
      draggable={false}
      aria-label={overall === null ? `Open ${name}'s scores` : `${name} scores ${Math.round(overall)}% this month. Open scores`}
      title="Score this month"
      className="relative z-10 inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-border bg-surface px-1.5 t-meta font-display font-bold tabular-nums transition-colors duration-150 hover:border-primary-300 hover:bg-primary-500/5 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:h-9"
    >
      <Trophy className="size-3 shrink-0 text-text-light" strokeWidth={2.5} aria-hidden="true" />
      {map === undefined ? (
        <span className="text-text-light">...</span>
      ) : (
        <span className={overall === null ? 'text-text-light' : TONE_TEXT[tone]}>{overall === null ? '-' : `${Math.round(overall)}%`}</span>
      )}
    </Link>
  );
};

const CHIP_TONE = {
  neutral: { dot: 'bg-text-muted', text: undefined },
  primary: { dot: 'bg-primary-600 dark:bg-primary-400', text: undefined },
  coral: { dot: 'bg-coral-500', text: undefined },
  success: { dot: 'bg-success', text: 'text-success' },
  warning: { dot: 'bg-warning', text: 'text-warning' },
  danger: { dot: 'bg-danger', text: 'text-danger' },
} as const;

export const CardChip = ({ icon, label, tone = 'neutral', title }: { icon?: LucideIcon | false; label: string; tone?: keyof typeof CHIP_TONE; title?: string }) => (
  <IconChip icon={icon} label={label} tone={CHIP_TONE[tone].dot} labelClassName={CHIP_TONE[tone].text} title={title ?? label} soft={tone !== 'neutral'} />
);

const BLOCK_TEXT = {
  primary: 'text-text',
  coral: 'text-text',
  success: 'text-success-strong dark:text-success',
  warning: 'text-warning',
  neutral: 'text-text',
} as const;

interface StatBlockProps {
  label: string;
  value: ReactNode;
  caption?: string | null;
  tone?: keyof typeof BLOCK_TEXT;
  loading?: boolean;
}

export const StatBlock = ({ label, value, caption, tone = 'primary', loading = false }: StatBlockProps) => (
  <div className="flex min-w-0 flex-col items-center gap-0.5 px-2">
    {loading ? (
      <Skeleton className="h-5 w-10" />
    ) : (
      <span className={cn('max-w-full truncate t-card font-display font-bold tabular-nums', BLOCK_TEXT[tone])}>{value}</span>
    )}
    <span className="max-w-full truncate t-meta font-display text-text-muted">{caption ? `${label}, ${caption}` : label}</span>
  </div>
);

export const STAT_STRIP = 'grid grid-cols-2 divide-x divide-border/60 rounded-xl bg-surface-hover/50 py-2';

const TONE_TEXT = { success: 'text-success', warning: 'text-warning', danger: 'text-danger', neutral: 'text-text' } as const;
const TONE_BAR = { success: 'bg-success', warning: 'bg-warning', danger: 'bg-danger', neutral: 'bg-primary-500' } as const;

const ZONES = 'linear-gradient(to right, color-mix(in oklab, var(--color-danger) 16%, transparent) 50%, color-mix(in oklab, var(--color-warning) 16%, transparent) 50% 80%, color-mix(in oklab, var(--color-success) 16%, transparent) 80%)';

const MODULES: { key: 'checklist' | 'ticket' | 'delegation'; label: string; icon: LucideIcon }[] = [
  { key: 'checklist', label: 'Checklists', icon: ClipboardCheck },
  { key: 'ticket', label: 'Tickets', icon: TicketCheck },
  { key: 'delegation', label: 'Delegations', icon: ClipboardList },
];

const RangeLine = ({ value, tone, size = 'md', delay = 0 }: { value: number; tone: keyof typeof TONE_BAR; size?: 'sm' | 'md'; delay?: number }) => (
  <span
    className={cn('relative block w-full overflow-hidden rounded-full', size === 'md' ? 'h-2.5' : 'h-1.5')}
    style={{ background: ZONES, ['--stat-delay' as string]: `${delay}ms` }}
    aria-hidden="true"
  >
    <span className={cn('bar-grow absolute inset-y-0 left-0 rounded-full', TONE_BAR[tone])} style={{ width: `${Math.max(2, Math.min(100, value))}%` }} />
    <span className="absolute inset-y-0 w-px bg-surface/80" style={{ left: '50%' }} />
    <span className="absolute inset-y-0 w-px bg-surface/80" style={{ left: '80%' }} />
  </span>
);

export const ScoreCell = ({ kind, id, name, row, from, to, failed }: ScoreStripProps) => {
  if (row === undefined && !failed) return <Skeleton className="h-4 w-10 ml-auto" />;
  const overall = row?.overall ?? null;
  const tone = overall === null ? 'neutral' : rateTone(overall, row?.totalDue ?? 0);
  return (
    <Link
      viewTransition
      to={scoresHref(kind, id, name, from, to)}
      onClick={(e) => e.stopPropagation()}
      aria-label={overall === null ? `Open ${name}'s scores` : `${name} scores ${Math.round(overall)}% this month. Open scores`}
      className="inline-flex min-h-8 pointer-coarse:min-h-11 items-center justify-end rounded-md px-1.5 t-card font-display font-bold tabular-nums transition-colors duration-150 ease-out hover:bg-primary-500/10 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
    >
      <span className={overall === null ? 'text-text-light' : TONE_TEXT[tone]}>{overall === null ? '-' : `${Math.round(overall)}%`}</span>
    </Link>
  );
};

interface ScoreStripProps {
  kind: ScoreKind;
  id: string;
  name: string;
  row: ExplorerRow | null | undefined;
  from: string;
  to: string;
  failed?: boolean;
}

export const ScoreStrip = ({ kind, id, name, row, from, to, failed }: ScoreStripProps) => {
  const overall = row?.overall ?? null;
  const due = row?.totalDue ?? 0;
  const tone = overall === null ? 'neutral' : rateTone(overall, due);
  const loading = row === undefined && !failed;
  const modules = row
    ? MODULES.flatMap((m) => {
        const block: ExplorerBlock = row[m.key];
        return block.due > 0 && block.score !== null ? [{ ...m, score: block.score }] : [];
      })
    : [];

  // No score yet: one quiet line instead of a boxed strip that says nothing.
  if (!loading && overall === null) {
    return (
      <Link
        viewTransition
        to={scoresHref(kind, id, name, from, to)}
        aria-label={`Open ${name}'s scores`}
        className="relative z-10 flex items-center gap-2 self-start rounded-md t-meta font-display font-medium text-text-light outline-none transition-colors duration-150 hover:text-primary-700 dark:hover:text-primary-300 focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:min-h-11"
      >
        <Trophy className="size-3.5 shrink-0" aria-hidden="true" />
        {failed ? 'Score not loaded' : 'No score yet this month'}
      </Link>
    );
  }

  return (
    <Link
      viewTransition
      to={scoresHref(kind, id, name, from, to)}
      aria-label={`Open ${name}'s scores`}
      className="@container/score group/score relative z-10 flex flex-col gap-2.5 rounded-xl border border-border/60 bg-surface-hover/50 p-3 transition-colors duration-150 hover:border-primary-300 hover:bg-primary-500/5 active:scale-[0.985] outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:bg-surface-hover/30"
    >
      <span className="flex items-center gap-2.5">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-500/10 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300" aria-hidden="true">
          <Trophy className="size-4" strokeWidth={2.25} />
        </span>
        <span className="min-w-0 flex-1 truncate t-meta font-display font-semibold text-text-secondary"><span className="@max-[20rem]/score:hidden">Score this month</span><span className="hidden @max-[20rem]/score:inline">This month</span></span>
        {loading ? (
          <Skeleton className="h-5 w-12" />
        ) : overall !== null && (
          <>
            <span className={cn('t-stat font-display font-extrabold leading-none tabular-nums', TONE_TEXT[tone])}>
              <CountUp value={Math.round(overall)} fromZero format={(n) => `${n}%`} />
            </span>
            <span className="hidden @[22rem]/score:inline-flex"><ToneChip tone={tone} /></span>
          </>
        )}
        <ChevronRight className="size-4 shrink-0 text-text-light transition-transform duration-150 group-hover/score:translate-x-0.5" aria-hidden="true" />
      </span>

      {overall !== null && (
        <span className="flex flex-col gap-1">
          <RangeLine value={overall} tone={tone} />
          <span className="relative block h-3.5 t-meta font-medium text-text-light @max-[18rem]/score:hidden" aria-hidden="true">
            <span className="absolute left-0">0</span>
            <span className="absolute -translate-x-1/2" style={{ left: '50%' }}>50</span>
            <span className="absolute -translate-x-1/2" style={{ left: '80%' }}>80</span>
            <span className="absolute right-0">100</span>
          </span>
        </span>
      )}

      {modules.length > 0 && (
        <span className="grid grid-cols-3 gap-2 border-t border-border/50 pt-2.5">
          {modules.map((m, i) => {
            const t = rateTone(m.score, Number.MAX_SAFE_INTEGER);
            return (
              <span key={m.key} className="flex min-w-0 flex-col gap-1" title={`${m.label}: ${Math.round(m.score)}%`}>
                {/* The name gets its own line so it never shares width with the percent; narrow strips show only the icon. */}
                <span className="flex min-w-0 items-center gap-1 text-text-muted">
                  <m.icon className="size-3.5 shrink-0" strokeWidth={2.25} aria-label={m.label} />
                  <span className="truncate t-meta font-medium @max-[19rem]/score:hidden">{m.label}</span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="min-w-0 flex-1"><RangeLine value={m.score} tone={t} size="sm" delay={120 + i * 70} /></span>
                  <span className={cn('shrink-0 t-meta font-display font-bold tabular-nums', TONE_TEXT[t])}>{Math.round(m.score)}%</span>
                </span>
              </span>
            );
          })}
        </span>
      )}
    </Link>
  );
};
