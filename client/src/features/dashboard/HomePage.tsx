import { startTransition, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Navigate, useSearchParams } from 'react-router';
import { SlidersHorizontal } from 'lucide-react';
import type { Ticket } from '../../api/ticket';
import { useAuth } from '../../context/AuthContext';
import { clearDashboardOrigin } from '../../lib/dashboardOrigin';
import { useSavedOrder } from '../../lib/savedOrder';
import { useIsPhone } from '../../lib/useMediaQuery';
import { CriticalRunsPanel } from '../checklist/instance/CriticalRunsPanel';
import { VeryCriticalPanel } from '../checklist/instance/VeryCriticalPanel';
import { useOrgToday } from '../checklist/useOrgToday';
import { AlertsOffCard } from '../notifications/AlertsOffCard';
import { canUseScoreExplorer } from '../scores/teamScoreView';
import { useTicketsPagedQuery } from '../tickets/hook';
import { useDetailBeside } from '../workPage/RecordDetail';
import { SplitView, WorkPage } from '../workPage/WorkPage';
import { ToolbarButton, WorkToolbar } from '../workPage/WorkToolbar';
import { dashboardViewFor } from './dashboardView';
import { ComingUp } from './home/ComingUp';
import { CustomizeHome } from './home/CustomizeHome';
import { DoFirst } from './home/DoFirst';
import { ApprovalsHero, MyChecklistsHero } from './home/HomeHero';
import { CoverNotice, PickedApprovalsNotice, WorkingDayNotice } from './home/HomeNotices';
import { NewWorkPopup } from './home/NewWorkPopup';
import { NumbersToday, type HomeScope } from './home/NumbersToday';
import { StreakSection } from './home/Streak';
import { TeamToday } from './home/TeamToday';
import { TeamWeek } from './home/TeamWeek';
import { useHomeLayout, type HomeSectionId } from './homeLayout';
import { OverdueTicketsPopup } from './OverdueTicketsPopup';
import { useApprovalSources } from './useApprovalSources';
import { useDashboardSummaries } from './useDashboardSummaries';

const NO_TICKETS: Ticket[] = [];
const SCOPE_KEY = 'tm-home-stat-scope';
const CHANGE_LABEL = 'Change what shows here';

const SCOPE_TABS: readonly { value: HomeScope; label: string }[] = [
  { value: 'overall', label: 'My team' },
  { value: 'mine', label: 'My own' },
];
const ORG_SCOPE_TABS: typeof SCOPE_TABS = [{ value: 'overall', label: 'Everyone' }, SCOPE_TABS[1]];

/** Sits beside the main column where there is room. */
const SIDE_SECTIONS: ReadonlySet<HomeSectionId> = new Set(['critical', 'soon', 'streak']);

const readScope = (): HomeScope => {
  try {
    return window.localStorage.getItem(SCOPE_KEY) === 'mine' ? 'mine' : 'overall';
  } catch {
    return 'overall';
  }
};

const saveScope = (scope: HomeScope) => {
  try {
    window.localStorage.setItem(SCOPE_KEY, scope);
  } catch {
    return;
  }
};

/** Late tickets first, then what is new, one popup at a time. */
const HomePopups = ({ userId }: { userId: string }) => {
  const { data, isPending } = useTicketsPagedQuery({ page: 1, bucket: 'delayed', assigneeIds: [userId] }, true);
  const [lateOpen, setLateOpen] = useState(false);
  return (
    <>
      <OverdueTicketsPopup tickets={data?.data ?? NO_TICKETS} total={data?.meta?.total} userId={userId} onOpenChange={setLateOpen} />
      <NewWorkPopup userId={userId} hold={isPending || lateOpen} />
    </>
  );
};

export const HomePage = () => {
  const { user } = useAuth();
  const isPhone = useIsPhone();
  const beside = useDetailBeside();
  const today = useOrgToday();
  const view = useMemo(() => dashboardViewFor(user?.role), [user?.role]);
  const { queueHref } = useApprovalSources();
  const [params, setParams] = useSearchParams();
  const [customizing, setCustomizing] = useState(false);

  useEffect(() => clearDashboardOrigin(), []);

  const asked = params.get('scope');
  const picked = asked === 'mine' || asked === 'overall' ? asked : readScope();
  const scope: HomeScope = view.hasTeamTabs ? picked : 'mine';
  const isTeam = scope === 'overall';
  const changeScope = (next: HomeScope) => {
    if (next === scope) return;
    saveScope(next);
    startTransition(() => {
      setParams((prev) => {
        const out = new URLSearchParams(prev);
        out.set('scope', next);
        return out;
      }, { replace: true });
    });
  };

  const { kpi } = useDashboardSummaries(isTeam ? undefined : 'mine');
  const layout = useHomeLayout(user?.id);
  const canSeeScores = canUseScoreExplorer(user?.role);
  const available: HomeSectionId[] = [
    ...(isTeam && view.isHod ? (['critical'] as const) : []),
    'stats',
    'first',
    ...(isTeam && canSeeScores ? (['myTeam'] as const) : []),
    // Wider screens show these days beside each name instead.
    ...(isTeam && canSeeScores && isPhone ? (['teamWeek'] as const) : []),
    'soon',
    'streak',
  ];
  const [order, move] = useSavedOrder(`tm-home-order:${user?.id ?? 'anon'}`, available);
  const teamView = view.orgWide ? 'department' : 'person';

  const section: Record<HomeSectionId, () => ReactNode> = {
    critical: () => <CriticalRunsPanel key="critical" />,
    stats: () => <NumbersToday key="stats" kpi={kpi} scope={scope} />,
    first: () => <DoFirst key="first" scope={scope} />,
    myTeam: () => <TeamToday key="myTeam" view={teamView} />,
    teamWeek: () => <TeamWeek key="teamWeek" view={teamView} />,
    soon: () => <ComingUp key="soon" today={today} />,
    streak: () => <StreakSection key="streak" full={beside && !isTeam} />,
  };
  const shown = order.filter((id) => !layout.isHidden(id));
  const render = (ids: readonly HomeSectionId[]) => ids.map((id) => section[id]());
  const notice = <WorkingDayNotice key="notice" today={today} />;
  const banners = (
    <>
      {isTeam && <VeryCriticalPanel />}
      {!view.hasTeamTabs && <PickedApprovalsNotice />}
      <CoverNotice />
      <AlertsOffCard canDismiss />
    </>
  );
  const hasToolbar = view.hasTeamTabs || !isPhone;
  const hasNumbers = shown.includes('stats');
  const Hero = isTeam ? ApprovalsHero : MyChecklistsHero;
  const hero = <Hero tall={beside && hasNumbers} />;

  if (view.hasTeamTabs && params.get('tab') === 'approvals') return <Navigate to={queueHref ?? '/verify'} replace />;

  const sideIds = shown.filter((id) => SIDE_SECTIONS.has(id));
  const mainIds = shown.filter((id) => id !== 'stats' && !SIDE_SECTIONS.has(id));
  /** The notice comes after the numbers, or first when they are hidden. */
  const afterNumbers = shown.indexOf('stats') + 1;

  return (
    <WorkPage title="Home" bare={!hasToolbar}>
      {hasToolbar && (
        <WorkToolbar
          scope={view.hasTeamTabs ? { value: scope, onChange: changeScope, tabs: view.orgWide ? ORG_SCOPE_TABS : SCOPE_TABS } : undefined}
          actions={!isPhone && <ToolbarButton label={CHANGE_LABEL} text={CHANGE_LABEL} icon={SlidersHorizontal} onClick={() => setCustomizing(true)} />}
        />
      )}
      {beside ? (
        <>
          {banners}
          {hasNumbers ? <div className="grid grid-cols-[18rem_minmax(0,1fr)] gap-6">{hero}{section.stats()}</div> : hero}
          <SplitView side={<>{isTeam ? [...render(sideIds.filter((id) => id === 'critical')), notice, ...render(sideIds.filter((id) => id !== 'critical'))] : render(sideIds)}</>}>
            {render(mainIds)}
            {!isTeam && notice}
          </SplitView>
        </>
      ) : (
        <>
          {banners}
          {hero}
          {render(shown.slice(0, afterNumbers))}
          {notice}
          {render(shown.slice(afterNumbers))}
        </>
      )}
      {isPhone && (
        <button
          type="button"
          onClick={() => setCustomizing(true)}
          className="flex min-h-11 cursor-pointer items-center justify-center gap-2 self-center rounded-lg px-4 text-sm font-display font-medium text-text-muted outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
        >
          <SlidersHorizontal size={16} aria-hidden="true" />
          {CHANGE_LABEL}
        </button>
      )}
      {user && <HomePopups userId={user.id} />}
      <CustomizeHome open={customizing} sections={order} isHidden={layout.isHidden} onChange={layout.setVisible} onMove={move} onClose={() => setCustomizing(false)} />
    </WorkPage>
  );
};
