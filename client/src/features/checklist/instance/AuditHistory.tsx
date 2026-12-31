import { CalendarDays, ClipboardCheck, UserCheck } from 'lucide-react';
import { SlidingTabs, TabSlide, type SlidingTabOption } from '../../../components';
import { AuditPeopleChecked } from './AuditPeopleChecked';
import { AuditRuns } from './AuditRuns';
import { TAB_CHOICES, useAuditHistoryFilters, type AuditHistoryFilters } from './useAuditHistoryFilters';
import { useAuditLookups } from './useAuditLookups';

const ICONS = { audits: ClipboardCheck, dates: CalendarDays, people: UserCheck };
const TABS: readonly SlidingTabOption<AuditHistoryFilters['tab']>[] = TAB_CHOICES.map((tab) => ({ ...tab, icon: ICONS[tab.value] }));

const OWN_TABS = TABS.filter((tab) => tab.value !== 'people');

export const AuditHistory = () => {
  const filters = useAuditHistoryFilters();
  const lookups = useAuditLookups();
  const tabs = lookups.ownOnly ? OWN_TABS : TABS;
  const tab = lookups.ownOnly && filters.tab === 'people' ? 'audits' : filters.tab;
  return (
    <div className="mx-auto flex w-full max-w-(--container-width) flex-col gap-4 pt-2.5">
      <h1 className="sr-only">Audit history</h1>
      <SlidingTabs label="What to show" value={tab} options={tabs} onChange={(next) => filters.patch({ tab: next === 'audits' ? '' : next })} size="sm" fill="phone" className="self-start max-sm:self-stretch" />
      <TabSlide at={tabs.findIndex((t) => t.value === tab)} className="flex flex-col gap-4">
        {tab === 'people'
          ? <AuditPeopleChecked filters={filters} lookups={lookups} />
          : <AuditRuns filters={filters} lookups={lookups} grouped={tab === 'audits'} />}
      </TabSlide>
    </div>
  );
};
