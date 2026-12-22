import { cn } from '@/lib/utils';
import type { CSSProperties } from 'react';
import { PANEL_CLASS, Skeleton } from '../../components';
import { DeltaBadge } from '../../components/deltaBadge/DeltaBadge';
import { ScoreToneChip } from '../dashboard/ScoreToneChip';
import { CARD_PAD } from './controlStyles';
import type { ExplorerRow } from '../../api/scores';
import type { Delta } from '../../lib/percent';
import { MODULE_LABEL, SCORE_LABEL, type ScoreModule } from '../../lib/scoreLabels';
import { HowCalculated } from './HowCalculated';
import { ModuleBlock } from './ModuleBlock';
import { CountsLine, ScorePct } from './ScorePct';

interface ScoresTotalCardProps {
  total: ExplorerRow;
  modules: readonly ScoreModule[];
  title: string;
  capped: boolean;
  /** vs. the same span of time, one period earlier. Null while it's still loading or there's nothing to compare to. */
  overallDelta?: Delta | null;
}

const listWords = (words: string[]) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}`);

export const ScoresTotalCard = ({ total, modules, title, capped, overallDelta }: ScoresTotalCardProps) => {
  // Modules with nothing due fold into one line instead of each taking a box to say so.
  const active = modules.filter((m) => total[m].due > 0);
  const idle = modules.filter((m) => total[m].due === 0);
  return (
    // Phones use ScoresMobileTotals instead; this full card is for sm and up.
    <section aria-label={`${title}, totals`} className={cn(PANEL_CLASS, '@container hidden flex-col gap-5 sm:flex', CARD_PAD)}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="t-section font-display font-bold text-text line-clamp-2">{title}</h2>
          {capped && <p className="t-meta text-text-muted">Counted up to today</p>}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <span className="flex items-center gap-0.5 t-meta text-text-muted">
            {SCORE_LABEL.overall}
            <HowCalculated figure="overall" />
          </span>
          <span className="flex items-center gap-2">
            <span className="t-stat font-display"><ScorePct value={total.overall} strong /></span>
            <ScoreToneChip value={total.overall} />
            <DeltaBadge delta={overallDelta ?? null} />
          </span>
        </div>
      </div>
      {active.length > 0 && (
        <div className={cn('grid grid-cols-1 gap-5', active.length > 1 && '@[50rem]:grid-cols-[repeat(var(--cols),minmax(0,1fr))] @[50rem]:divide-x @[50rem]:divide-border/60 @[50rem]:gap-0 @[50rem]:[&>*:not(:first-child)]:pl-5 @[50rem]:[&>*:not(:last-child)]:pr-5')} style={{ '--cols': active.length } as CSSProperties}>
          {active.map((m) => (
            <ModuleBlock
              key={m}
              bare
              module={m}
              block={total[m]}
              headerRight={<span className="t-meta font-medium tabular-nums text-text-muted">{total[m].due} due</span>}
              counts={<CountsLine done={total[m].done} late={total[m].late} notDone={total[m].notDone} open={total[m].open} />}
            />
          ))}
        </div>
      )}
      {idle.length > 0 && (
        <p className={cn('t-meta text-text-muted', active.length > 0 && 'border-t border-border/60 pt-3')}>
          {active.length === 0 ? 'Nothing was due in this period.' : `No ${listWords(idle.map((m) => MODULE_LABEL[m].toLowerCase()))} due in this period.`}
        </p>
      )}
    </section>
  );
};

export const ScoresTotalSkeleton = () => (
  <div className={cn(PANEL_CLASS, 'flex flex-col gap-4', CARD_PAD)} role="status" aria-label="Loading the totals">
    <Skeleton className="h-10 w-2/3 rounded-lg" />
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {[0, 1, 2].map((i) => <Skeleton key={i} className="h-24 rounded-lg" />)}
    </div>
  </div>
);
