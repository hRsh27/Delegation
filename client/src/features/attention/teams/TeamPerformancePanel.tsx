import { useCallback, useState } from 'react';
import { ChevronDown, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapse, EmptyState, IconChip, InlineError, Skeleton, SlidingTabs, TabSlide } from '../../../components';
import { PANEL_CLASS } from '../../../components/entityCard';
import type { TeamPeriod } from '../../../api/exceptions';
import { PersonAttentionSheet } from '../PersonAttentionSheet';
import { ARC_ORDER, STATUS_LOOK } from '../rings/ringView';
import { useTeamPerformance } from '../useAttention';
import { TeamRow } from './TeamRow';
import { rangeText } from './teamView';

const PERIOD_TABS: readonly { value: TeamPeriod; label: string }[] = [
  { value: 'current', label: 'This week and month' },
  { value: 'last', label: 'Last week and month' },
];

/** Opens to each department's week and month, so its head and team can be told how they did. */
export const TeamPerformancePanel = () => {
  const [open, setOpen] = useState(false);
  const [period, setPeriod] = useState<TeamPeriod>('current');
  const [openTeam, setOpenTeam] = useState<string | null>(null);
  const [openPerson, setOpenPerson] = useState<string | null>(null);
  const query = useTeamPerformance(period, open);
  const data = query.data;
  const toggleTeam = useCallback((id: string) => setOpenTeam((was) => (was === id ? null : id)), []);

  const body = () => {
    if (query.isError && !data) return <div className="p-3 sm:p-4"><InlineError message="Couldn't load the teams." onRetry={() => void query.refetch()} /></div>;
    if (!data) {
      return (
        <div className="flex flex-col divide-y divide-border/60" role="status" aria-label="Loading">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex h-19 items-center gap-3 px-3 sm:px-4">
              <Skeleton className="h-4 w-32" />
              <span className="flex-1" />
              <Skeleton className="size-13 rounded-full" />
              <Skeleton className="size-13 rounded-full" />
            </div>
          ))}
        </div>
      );
    }
    if (data.teams.length === 0) return <EmptyState size="compact" icon={Users} title="No checklists due" description="Teams show here once they have a checklist due." />;
    return (
      <ul className={cn('flex flex-col divide-y divide-border/60 transition-opacity duration-200', query.isPlaceholderData && 'opacity-60')} aria-busy={query.isPlaceholderData}>
        {data.teams.map((team) => <TeamRow key={team.id} team={team} info={data} open={openTeam === team.id} onToggle={toggleTeam} onOpenPerson={setOpenPerson} />)}
      </ul>
    );
  };

  return (
    <section aria-label="Team performance" className={cn(PANEL_CLASS, 'overflow-clip')}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="team-performance"
        onClick={() => setOpen((was) => !was)}
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left outline-none transition-colors duration-150 hover:bg-surface-hover/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 sm:px-4"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="t-card font-display font-bold text-text">Team performance</span>
          <span className="t-meta text-text-muted">Weekly and monthly, for each head and team</span>
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-text-muted transition-transform duration-150', open && 'rotate-180')} aria-hidden="true" />
      </button>
      <Collapse open={open} lazy id="team-performance">
        <div className="flex flex-col border-t border-border/60">
          <div className="flex flex-col gap-3 border-b border-border/60 p-3 sm:px-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <SlidingTabs label="Period" value={period} options={PERIOD_TABS} onChange={setPeriod} size="sm" fill="phone" className="sm:w-fit" />
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="group" aria-label="What the ring colours mean">
                {ARC_ORDER.map((status) => <IconChip key={status} icon={STATUS_LOOK[status].icon} tone={STATUS_LOOK[status].tone} label={STATUS_LOOK[status].label} />)}
              </div>
            </div>
            <p className="t-meta text-text-muted">
              {data && `Week ${rangeText(data.windows.week)}, month ${rangeText(data.windows.month)}. `}
              The score is checklists filled out of checklists due. Pending ones are not counted yet.
            </p>
          </div>
          <TabSlide at={PERIOD_TABS.findIndex((t) => t.value === period)}>{body()}</TabSlide>
        </div>
      </Collapse>
      <PersonAttentionSheet userId={openPerson} onClose={() => setOpenPerson(null)} />
    </section>
  );
};
