import { ClipboardCheck, UserCheck } from 'lucide-react';
import { SlidingTabs, type SlidingTabOption } from '../../../components';
import { AuditPeopleChecked } from './AuditPeopleChecked';
import { AuditRuns } from './AuditRuns';
import { useAuditHistoryFilters, type AuditHistoryFilters } from './useAuditHistoryFilters';
import { useAuditLookups } from './useAuditLookups';

const TABS: readonly SlidingTabOption<AuditHistoryFilters['tab']>[] = [
  { value: 'audits', label: 'Audits', icon: ClipboardCheck },
  { value: 'people', label: 'People checked', icon: UserCheck },
];

export const AuditHistory = () => {
  const filters = useAuditHistoryFilters();
  const lookups = useAuditLookups();
  const Body = filters.tab === 'people' ? AuditPeopleChecked : AuditRuns;
  return (
    <div className="mx-auto flex w-full max-w-(--container-width) flex-col gap-4 pt-2.5">
      <h1 className="sr-only">Audit history</h1>
      <SlidingTabs label="What to show" value={filters.tab} options={TABS} onChange={(tab) => filters.patch({ tab: tab === 'people' ? tab : '' })} size="sm" fill="phone" className="self-start max-sm:self-stretch" />
      <Body filters={filters} lookups={lookups} />
    </div>
  );
};
