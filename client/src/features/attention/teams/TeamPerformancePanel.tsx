import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapse } from '../../../components';
import { PANEL_CLASS } from '../../../components/entityCard';
import type { TeamPeriod } from '../../../api/exceptions';
import { useKeptOnBack } from '../../../lib/useKeptOnBack';
import { PersonAttentionSheet } from '../PersonAttentionSheet';
import { usePrefetchTeamPerformance } from '../useAttention';
import { TeamPerformanceList } from './TeamPerformanceList';

/** Opens to each department's week and month, so its head and team can be told how they did. */
export const TeamPerformancePanel = () => {
  const [open, setOpen] = useKeptOnBack('teams-open', false);
  const [period, setPeriod] = useKeptOnBack<TeamPeriod>('teams-period', 'current');
  const [openPerson, setOpenPerson] = useKeptOnBack<string | null>('teams-person', null);
  const prefetch = usePrefetchTeamPerformance(period);

  return (
    <section aria-label="Team performance" className={cn(PANEL_CLASS, 'overflow-clip')}>
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="team-performance"
          onPointerEnter={prefetch}
          onFocus={prefetch}
          onClick={() => setOpen((was) => !was)}
          className="flex min-h-12 w-full cursor-pointer items-center gap-3 px-3 py-2 text-left outline-none transition-colors duration-150 ease-out hover:bg-surface-hover/50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 sm:min-h-14 sm:px-4"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="t-card font-display font-bold text-text">Team performance</span>
            <span className="t-meta font-normal text-text-muted max-sm:hidden">Checklists filled out of checklists due, for each head and team</span>
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-text-muted transition-transform duration-150', open && 'rotate-180')} aria-hidden="true" />
        </button>
      </h2>
      <Collapse open={open} lazy id="team-performance">
        <TeamPerformanceList period={period} onPeriod={setPeriod} onOpenPerson={setOpenPerson} />
      </Collapse>
      <PersonAttentionSheet userId={openPerson} onClose={() => setOpenPerson(null)} />
    </section>
  );
};
