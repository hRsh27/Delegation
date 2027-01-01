import { Suspense, lazy, useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { CalendarClock, ClipboardList, ShieldCheck, TicketPlus } from 'lucide-react';
import { Fab, PageHeader, PageBackButton, type FabAction } from '../../components';
import { cn } from '@/lib/utils';
import { useIsPhone } from '../../lib/useMediaQuery';
import { useUrlText } from '../../lib/useUrlText';
import { PhonePage } from '../tasks/phone/PhonePage';
import { PhoneTabBar } from '../tasks/phone/PhoneTabBar';
import { PHONE_ICON_BUTTON_CLASS } from '../tasks/phone/phoneClasses';
import { PHONE_PAGE_TINT } from '../tasks/phone/phoneTaskDisplay';
import { useAuth } from '../../context/AuthContext';
import { PeriodTabControl } from '../dashboard/PeriodTabControl';
import { ApprovalCoverSkeleton } from '../checklist/ApprovalCoverSkeleton';
import { ApprovalListSkeleton } from '../verification/ApprovalList';
import { TeamWorkApprovals } from './approvals/TeamWorkApprovals';

const ChecklistApprovals = lazy(() => import('../checklist/instance/ChecklistApprovals').then((m) => ({ default: m.ChecklistApprovals })));
const ApprovalCoverCard = lazy(() => import('../checklist/ApprovalCoverCard').then((m) => ({ default: m.ApprovalCoverCard })));

type ApprovalsTab = 'work' | 'checklists';

const TABS: readonly ApprovalsTab[] = ['work', 'checklists'];
const LABELS: Record<ApprovalsTab, string> = { work: 'Tickets and delegations', checklists: 'Checklists' };
const SHORT_LABELS: Partial<Record<ApprovalsTab, string>> = { work: 'Work' };
const PHONE_TABS: { value: ApprovalsTab; label: string }[] = [
  { value: 'work', label: 'Work' },
  { value: 'checklists', label: 'Checklists' },
];
const COVER_ROLES = new Set(['ADMIN', 'PC', 'MANAGER', 'SENIOR']);

export const TeamApprovalsPage = () => {
  const [params, setParams] = useSearchParams();
  const tab: ApprovalsTab = params.get('tab') === 'checklists' ? 'checklists' : 'work';
  const navigate = useNavigate();
  const { user } = useAuth();
  const isPhone = useIsPhone();
  const [coverRequest, setCoverRequest] = useState(0);

  const [coverOpen, setCoverOpen] = useState(false);
  const canCover = !!user && COVER_ROLES.has(user.role);

  const actions: FabAction[] = [
    { key: 'ticket', label: 'New ticket', description: 'Report an issue or ask another team for help', icon: TicketPlus, onClick: () => navigate('/tickets?create=1') },
    { key: 'delegation', label: 'New delegation', description: 'Give a piece of work to someone', icon: ClipboardList, onClick: () => navigate('/tasks?create=1') },
    ...(canCover
      ? [{ key: 'cover', label: 'Approval cover', description: 'Going on leave? Let someone approve for you', icon: CalendarClock, onClick: () => setCoverRequest((n) => n + 1) }]
      : []),
  ];

  const change = (next: ApprovalsTab) => {
    setParams(next === 'work' ? {} : { tab: next }, { replace: true });
  };
  const commitSearch = useCallback((value: string) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (value) next.set('q', value);
    else next.delete('q');
    return next;
  }, { replace: true }), [setParams]);
  const [search, setSearch] = useUrlText(params.get('q') ?? '', commitSearch);

  if (isPhone) {
    return (
      <div className="isolate -mt-3.5 flex w-full flex-col gap-3">
        {tab === 'work' && <div aria-hidden="true" className={cn('fixed inset-0 -z-10', PHONE_PAGE_TINT)} />}
        <PageBackButton />
        <h1 className="sr-only">Team approvals</h1>
        <PhoneTabBar
          key={tab}
          scope={{ value: tab, onChange: change, tabs: PHONE_TABS }}
          search={tab === 'work' ? { value: search, onChange: setSearch, label: 'Search approvals by title', placeholder: 'Search by title' } : undefined}
          actions={canCover && (
            <button type="button" aria-label="Approval cover" onClick={() => setCoverOpen(true)} className={PHONE_ICON_BUTTON_CLASS}>
              <CalendarClock size={18} aria-hidden="true" />
            </button>
          )}
        />
        {tab === 'work' ? <TeamWorkApprovals /> : (
          <Suspense fallback={<ApprovalListSkeleton />}>
            <ChecklistApprovals embedded />
          </Suspense>
        )}
        {coverOpen && (
          <PhonePage title="Approval cover" description="Going on leave? Let someone else approve for you." leave="back" onLeave={() => setCoverOpen(false)}>
            <Suspense fallback={<ApprovalCoverSkeleton />}>
              <ApprovalCoverCard />
            </Suspense>
          </PhonePage>
        )}
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <PageBackButton />
      <PageHeader icon={ShieldCheck} title="Team approvals" subtitle="Decide on new requests, approve finished work and review checklists for your department." />
      <Suspense fallback={<ApprovalCoverSkeleton />}>
        <ApprovalCoverCard openRequest={coverRequest} />
      </Suspense>
      <PeriodTabControl value={tab} options={TABS} labels={LABELS} shortLabels={SHORT_LABELS} onChange={change} className="w-full sm:w-md" fill />
      {tab === 'work' ? (
        <TeamWorkApprovals />
      ) : (
        <Suspense fallback={<ApprovalListSkeleton />}>
          <ChecklistApprovals embedded />
        </Suspense>
      )}
      <Fab sheetTitle="Quick actions" aria-label="Quick actions" actions={actions} />
    </div>
  );
};
