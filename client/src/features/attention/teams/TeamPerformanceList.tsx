import { Users } from 'lucide-react';
import { EmptyState, IconChip, InlineError, Skeleton, SlidingTabs, TabSlide } from '../../../components';
import type { TeamPeriod } from '../../../api/exceptions';
import { useSmoothHeight } from '../../../lib/useSmoothHeight';
import { ARC_ORDER, STATUS_LOOK } from '../rings/ringView';
import { useTeamPerformance } from '../useAttention';
import { TeamRow } from './TeamRow';
import { SCORES_CLASS, SCORE_CLASS, TEAM_ROW_CLASS } from './teamLayout';
import { TEAM_SPANS, rangeText, spanLabel, spanWord } from './teamView';

const PERIOD_TABS: readonly { value: TeamPeriod; label: string }[] = [
  { value: 'current', label: 'This week and month' },
  { value: 'last', label: 'Last week and month' },
];

const LoadingRows = () => (
  <div className="flex flex-col divide-y divide-border/60" role="status" aria-label="Loading">
    {[0, 1, 2].map((i) => (
      <div key={i} className={TEAM_ROW_CLASS}>
        <Skeleton className="size-8 rounded-full max-sm:hidden" />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-32 max-w-full" />
          <Skeleton className="h-3 w-24 max-w-full" />
        </span>
        <span className={SCORES_CLASS}>
          {TEAM_SPANS.map((span) => <span key={span} className={SCORE_CLASS}><Skeleton className="size-13 rounded-full" /></span>)}
        </span>
        <span className="size-4 shrink-0" />
      </div>
    ))}
  </div>
);

interface TeamPerformanceListProps {
  period: TeamPeriod;
  onPeriod: (period: TeamPeriod) => void;
  onOpenPerson: (userId: string) => void;
}

/** The departments under one pair of headings, so every ring stands in the column of its week or month. */
export const TeamPerformanceList = ({ period, onPeriod, onOpenPerson }: TeamPerformanceListProps) => {
  const { data, isError, isPlaceholderData, refetch } = useTeamPerformance(period);
  const bodyRef = useSmoothHeight<HTMLDivElement>(data ? 'rows' : isError ? 'error' : 'loading');

  const body = () => {
    if (!data) return isError ? <div className="p-3 sm:p-4"><InlineError message="Couldn't load the teams." onRetry={() => void refetch()} /></div> : <LoadingRows />;
    if (data.teams.length === 0) return <EmptyState size="compact" icon={Users} title="No checklists due" description="Teams show here once they have a checklist due." />;
    return (
      <ul className="flex flex-col divide-y divide-border/60" aria-busy={isPlaceholderData}>
        {data.teams.map((team, i) => <TeamRow key={team.id} index={i} team={team} info={data} onOpenPerson={onOpenPerson} />)}
      </ul>
    );
  };

  return (
    <div className="flex flex-col border-t border-border/60">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 p-3 sm:px-4">
        <SlidingTabs label="Period" value={period} options={PERIOD_TABS} onChange={onPeriod} size="sm" fill="phone" className="sm:w-fit" />
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="group" aria-label="What the ring colours mean">
          {ARC_ORDER.map((status) => (
            <IconChip key={status} icon={STATUS_LOOK[status].icon} tone={STATUS_LOOK[status].tone} label={status === 'pending' ? <>Pending<span className="max-[380px]:sr-only">, not counted yet</span></> : STATUS_LOOK[status].label} />
          ))}
        </div>
      </div>
      <div className="flex items-center gap-3 border-y border-border/60 px-3 py-2 t-meta sm:px-4">
        <span className="min-w-0 flex-1 font-display font-semibold text-text-secondary">Department</span>
        <span className={SCORES_CLASS}>
          {TEAM_SPANS.map((span) => (
            <span key={span} className={SCORE_CLASS}>
              <span className="flex min-w-0 flex-col max-sm:w-full max-sm:items-center">
                <span className="font-display font-semibold text-text-secondary"><span className="max-sm:hidden">{spanLabel(span, period)}</span><span className="sm:hidden">{spanWord(span)}</span></span>
                <span className="whitespace-nowrap tabular-nums text-text-muted max-sm:hidden">{data ? rangeText(data.windows[span]) : '–'}</span>
              </span>
            </span>
          ))}
        </span>
        <span className="size-4 shrink-0" />
      </div>
      <div ref={bodyRef}>
        <TabSlide at={PERIOD_TABS.findIndex((t) => t.value === period)}>{body()}</TabSlide>
      </div>
    </div>
  );
};
