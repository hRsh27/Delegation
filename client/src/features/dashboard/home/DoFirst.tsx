import { useQuery } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { dashboardApi } from '../../../api/dashboard';
import { InlineError } from '../../../components';
import { DASHBOARD_QUERY_OPTIONS } from '../../../lib/dashboardQuery';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { handleQueryRetry } from '../../../lib/queryHelpers';
import { useSharedNow } from '../../../lib/useSharedNow';
import { todayPeriodBoundIso } from '../../checklist/checklistDisplay';
import { PhoneListRow, PhoneListSection, PhoneListSkeleton } from '../../tasks/phone/PhoneListRow';
import { RoundIcon } from '../../workPage/RecordDetail';
import { WORK_KIND, type WorkKind } from '../../workPage/workKinds';
import { workInOrder, workWhen } from './urgentWork';
import type { HomeScope } from './NumbersToday';

const SHOWN = 6;
const SHOWN_ON_PHONE = 4;
const ONE: Record<WorkKind, string> = { ticket: 'Ticket', delegation: 'Delegation', checklist: 'Checklist', todo: 'To-do' };

/** The open work itself, late work first. A team's rows also say whose it is. */
export const DoFirst = ({ scope }: { scope: HomeScope }) => {
  const navigate = useNavigate();
  const now = useSharedNow();
  const shown = useIsPhone() ? SHOWN_ON_PHONE : SHOWN;
  const isTeam = scope === 'overall';
  const today = todayPeriodBoundIso();
  const params = { metric: 'pending' as const, scope: isTeam ? ('visible' as const) : ('mine' as const), today };
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ['dashboard', 'work-items', params.metric, params.scope, today] as const,
    queryFn: () => dashboardApi.workItems(params),
    retry: handleQueryRetry,
    ...DASHBOARD_QUERY_OPTIONS,
  });

  if (isPending) return <PhoneListSkeleton label="Loading the work to do first" rows={shown} />;
  if (isError) return <InlineError message="Couldn't load the work to do first." onRetry={() => void refetch()} />;

  const rows = workInOrder(data.groups);
  const total = data.groups.reduce((sum, g) => sum + g.total, 0);
  return (
    <PhoneListSection
      title={isTeam ? 'Most urgent' : 'Do these first'}
      aside={total > shown && (
        <Link
          to={`/work?${new URLSearchParams({ metric: params.metric, scope: params.scope }).toString()}`}
          viewTransition
          className="-my-3.5 flex min-h-11 items-center rounded-lg px-1 font-semibold text-primary-600 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300"
        >
          See all {total}
        </Link>
      )}
    >
      {rows.slice(0, shown).map((row) => {
        const { icon, tone } = WORK_KIND[row.kind];
        const when = <span className={cn('tabular-nums', row.late && 'font-semibold text-alert dark:text-danger')}>{workWhen(row, now)}</span>;
        return (
          <PhoneListRow key={`${row.kind}-${row.id}`} id={row.id} title={row.title} avatar={<RoundIcon icon={icon} tone={tone} />} onOpen={() => void navigate(row.href, { viewTransition: true })} when={when}>
            <span>{[ONE[row.kind], isTeam && row.subtitle].filter(Boolean).join(' · ')}<span className="sm:hidden"> · {when}</span></span>
          </PhoneListRow>
        );
      })}
      {rows.length === 0 && (
        <li className="flex items-center gap-3 p-3">
          <RoundIcon icon={Check} tone="bg-success-strong" />
          <span className="text-sm text-text-muted">No open work right now.</span>
        </li>
      )}
    </PhoneListSection>
  );
};
