import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { Button, Skeleton } from '../../../components';
import { DASHBOARD_QUERY_OPTIONS } from '../../../lib/dashboardQuery';
import { clockText, dayText } from '../../../lib/dayText';
import { useSharedNow } from '../../../lib/useSharedNow';
import { getInstanceView, instanceDeadline, isNotOpenYet } from '../../checklist/checklistDisplay';
import { useMyFocusChecklistsQuery } from '../../checklist/hook';
import { usePcApprovalBuckets } from '../../pc/usePcApprovalBuckets';
import { useHeadRequests } from '../../tickets/approvals/useHeadRequests';

interface HeroLayout {
  /** Stands beside the numbers as a column. Otherwise it is a short band. */
  tall: boolean;
}

interface HeroProps extends HeroLayout {
  /** How many wait. Left out when nothing does. */
  count?: number;
  title: string;
  line: ReactNode;
  action?: { label: string; to: string };
}

/** The first thing to do today, with the page's one solid button. */
const Hero = ({ tall, count, title, line, action }: HeroProps) => {
  const navigate = useNavigate();
  return (
    <section aria-label={count === undefined ? title : `${count} ${title}`} className={cn('flex min-w-0 gap-4 rounded-2xl bg-primary-600 p-4 text-white sm:px-5 dark:bg-surface-active', tall ? 'flex-col justify-between' : 'items-center')}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h2 className={cn('flex font-display font-semibold', tall ? 'flex-col text-lg' : 'flex-wrap items-baseline gap-x-2 text-base')}>
          {count !== undefined && <span className={cn('leading-tight font-bold tabular-nums', tall ? 'text-5xl' : 'text-3xl')}>{count}</span>}
          {title}
        </h2>
        <p className="t-meta text-white/80 sm:text-sm">{line}</p>
      </div>
      {action && (
        <Button size="lg" onClick={() => void navigate(action.to, { viewTransition: true })} className="shrink-0 bg-white px-6 font-display text-primary-800 hover:bg-primary-50 focus-visible:ring-white max-sm:rounded-full max-sm:px-5 max-sm:text-sm">{action.label}</Button>
      )}
    </section>
  );
};

const HeroSkeleton = ({ tall }: HeroLayout) => <Skeleton className={cn('rounded-2xl', !tall && 'h-22')} />;

const counted = (n: number, one: string) => n > 0 && `${n} ${n === 1 ? one : `${one}s`}`;
const Late = ({ children }: { children: ReactNode }) => <b className="block font-semibold text-white">{children}</b>;

const LATE_AFTER_MS = 24 * 3_600_000;
const HEAD_APPROVALS = '/tickets/approvals';

/** Everything that waits for this person's yes. A department head also decides new requests before anyone can start. */
export const ApprovalsHero = ({ tall }: HeroLayout) => {
  const now = useSharedNow();
  const { approvals, ticket, delegation, checklist, total } = usePcApprovalBuckets();
  const requests = useHeadRequests(approvals.isHod);
  const asked = [...requests.tickets, ...requests.delegations];
  const waiting = total.pending + asked.length;
  if (approvals.isPending || requests.isPending) return <HeroSkeleton tall={tall} />;
  if (waiting === 0) {
    if (approvals.hasError || requests.isError) return <Hero tall={tall} title="Approvals did not load" line="Check your connection. This tries again by itself." />;
    return <Hero tall={tall} title="Nothing waiting for you" line="All approvals are done." />;
  }
  const late = total.old + asked.filter((r) => now - new Date(r.createdAt).getTime() > LATE_AFTER_MS).length;
  const finished = ticket.pending + delegation.pending;
  const parts = approvals.isHod
    ? [counted(asked.length, 'new request'), finished > 0 && `${finished} finished`, counted(checklist.pending, 'checklist')]
    : [counted(ticket.pending, 'ticket'), counted(delegation.pending, 'delegation'), counted(checklist.pending, 'checklist')];
  return (
    <Hero
      tall={tall}
      count={waiting}
      title={`${waiting === 1 ? 'approval' : 'approvals'} waiting`}
      line={<>{parts.filter(Boolean).join(', ')}{late > 0 && <Late>{late} late</Late>}</>}
      action={{ label: 'Review', to: asked.length > 0 ? HEAD_APPROVALS : approvals.queueHref ?? '/verify' }}
    />
  );
};

/** Not handed in yet, or sent back. */
const TO_DO: ReadonlySet<string> = new Set(['NOT_SUBMITTED', 'REJECTED']);

export const MyChecklistsHero = ({ tall }: HeroLayout) => {
  const now = useSharedNow();
  const { data, isPending } = useMyFocusChecklistsQuery(DASHBOARD_QUERY_OPTIONS);
  if (isPending) return <HeroSkeleton tall={tall} />;

  const open = (data ?? [])
    .map((run) => ({ run, view: getInstanceView(run, now), due: instanceDeadline(run) }))
    .filter(({ run, view }) => !view.closed && !isNotOpenYet(view) && TO_DO.has(run.verificationStatus))
    .sort((a, b) => a.due - b.due);
  const first = open.at(0);
  if (!first) return <Hero tall={tall} title="Nothing waiting for you" line="You have no checklists to do right now." />;

  const at = new Date(first.due);
  const when = at.toDateString() === new Date(now).toDateString() ? clockText(at) : `${dayText(at)}, ${clockText(at)}`;
  const subject = open.length === 1 ? 'It' : 'First one';
  return (
    <Hero
      tall={tall}
      count={open.length}
      title={`${open.length === 1 ? 'checklist' : 'checklists'} to do now`}
      line={first.due < now ? <Late>{subject} was due {when}</Late> : `${subject} is due ${when}`}
      action={{ label: 'Start', to: `/checklists/${first.run.id}` }}
    />
  );
};
