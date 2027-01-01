import { Suspense, lazy, useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { PageBackButton } from '../../components';
import { useIsPhone } from '../../lib/useMediaQuery';
import { useUrlText } from '../../lib/useUrlText';
import type { ApprovalsTab } from '../checklist/instance/ChecklistApprovals';
import { PhoneListSkeleton } from '../tasks/phone/PhoneListRow';
import type { PageTabsProps } from '../workPage/UnderlineTabs';
import { WorkPage } from '../workPage/WorkPage';
import { WorkToolbar } from '../workPage/WorkToolbar';
import { CoverButton } from './approvals/CoverButton';
import { TeamWorkApprovals } from './approvals/TeamWorkApprovals';

const ChecklistApprovals = lazy(() => import('../checklist/instance/ChecklistApprovals').then((m) => ({ default: m.ChecklistApprovals })));

const TITLE = 'Team approvals';

const WorkTab = ({ scope }: { scope: PageTabsProps<ApprovalsTab> }) => {
  const isPhone = useIsPhone();
  const [params, setParams] = useSearchParams();
  const commitSearch = useCallback((value: string) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set('q', value);
    else next.delete('q');
    return next;
  }, { replace: true }), [setParams]);
  const [search, setSearch] = useUrlText(params.get('q') ?? '', commitSearch);
  return (
    <WorkPage title={TITLE}>
      <WorkToolbar
        scope={scope}
        before={!isPhone && <CoverButton />}
        search={{ value: search, onChange: setSearch, label: 'Search approvals by title', placeholder: 'Search by title' }}
        actions={isPhone && <CoverButton />}
      />
      <TeamWorkApprovals />
    </WorkPage>
  );
};

/** What a team head decides: new and finished work on one tab, sent-in checklists on the other. */
export const TeamApprovalsPage = () => {
  const [params, setParams] = useSearchParams();
  const isPhone = useIsPhone();
  const tab: ApprovalsTab = params.get('tab') === 'checklists' ? 'checklists' : 'work';
  const scope: PageTabsProps<ApprovalsTab> = {
    value: tab,
    onChange: (next) => setParams(next === 'work' ? {} : { tab: next }, { replace: true }),
    tabs: [
      { value: 'work', label: isPhone ? 'Work' : 'Tickets and delegations' },
      { value: 'checklists', label: 'Checklists' },
    ],
  };
  return (
    <>
      <PageBackButton />
      {tab === 'work' ? <WorkTab scope={scope} /> : (
        <Suspense fallback={<WorkPage title={TITLE}><WorkToolbar scope={scope} /><PhoneListSkeleton label="Loading checklists" /></WorkPage>}>
          <ChecklistApprovals title={TITLE} scope={scope} lead={!isPhone && <CoverButton />} />
        </Suspense>
      )}
    </>
  );
};
