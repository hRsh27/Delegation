import { BadgeCheck, Check, ClipboardCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { Button, Skeleton } from '../../../components';
import { DASHBOARD_QUERY_OPTIONS } from '../../../lib/dashboardQuery';
import { clockText, dayText } from '../../../lib/dayText';
import { useSharedNow } from '../../../lib/useSharedNow';
import { getInstanceView, instanceDeadline, isNotOpenYet } from '../../checklist/checklistDisplay';
import { useMyFocusChecklistsQuery } from '../../checklist/hook';
import { usePcApprovalBuckets } from '../../pc/usePcApprovalBuckets';
import type { PhoneStatus } from '../../tasks/phone/phoneTaskDisplay';
import { RoundIcon } from '../../workPage/RecordDetail';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface HeroProps {
  icon: PhoneStatus['icon'];
  tone: string;
  title: string;
  line: ReactNode;
  action?: { label: string; to: string };
}

/** The first thing to do today, with the page's one solid button. */
const Hero = ({ icon, tone, title, line, action }: HeroProps) => {
  const navigate = useNavigate();
  return (
    <section aria-label={title} className={cn(CARD_CLASS, 'flex min-h-18 items-center gap-3 p-3 sm:p-4')}>
      <RoundIcon icon={icon} tone={tone} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h2 className="text-base font-display font-semibold text-text">{title}</h2>
        <p className="t-meta text-text-muted sm:text-sm">{line}</p>
      </div>
      {action && (
        <Button size="lg" onClick={() => void navigate(action.to, { viewTransition: true })} className="shrink-0 px-6 font-display max-sm:rounded-full max-sm:px-5 max-sm:text-sm">{action.label}</Button>
      )}
    </section>
  );
};

const HeroSkeleton = () => <Skeleton className="h-18 rounded-2xl" />;

const counted = (n: number, one: string) => n > 0 && `${n} ${n === 1 ? one : `${one}s`}`;
const Late = ({ children }: { children: ReactNode }) => <b className="font-semibold text-alert dark:text-danger">{children}</b>;

export const ApprovalsHero = () => {
  const { approvals, ticket, delegation, checklist, total } = usePcApprovalBuckets();
  if (total.pending === 0) {
    if (approvals.isPending) return <HeroSkeleton />;
    if (approvals.hasError) return <Hero icon={BadgeCheck} tone="bg-solid-muted" title="Approvals did not load" line="Check your connection. This tries again by itself." />;
    return <Hero icon={Check} tone="bg-success-strong" title="Nothing waiting for you" line="All approvals are done." />;
  }
  const parts = [counted(ticket.pending, 'ticket'), counted(delegation.pending, 'delegation'), counted(checklist.pending, 'checklist')].filter(Boolean).join(', ');
  return (
    <Hero
      icon={BadgeCheck}
      tone="bg-status-verify"
      title={`${total.pending} ${total.pending === 1 ? 'approval' : 'approvals'} waiting`}
      line={<>{parts}{total.old > 0 && <> · <Late>{total.old} late</Late></>}</>}
      action={{ label: 'Review', to: approvals.queueHref ?? '/verify' }}
    />
  );
};

/** Not handed in yet, or sent back. */
const TO_DO: ReadonlySet<string> = new Set(['NOT_SUBMITTED', 'REJECTED']);

export const MyChecklistsHero = () => {
  const now = useSharedNow();
  const { data, isPending } = useMyFocusChecklistsQuery(DASHBOARD_QUERY_OPTIONS);
  if (isPending) return <HeroSkeleton />;

  const open = (data ?? [])
    .map((run) => ({ run, view: getInstanceView(run, now), due: instanceDeadline(run) }))
    .filter(({ run, view }) => !view.closed && !isNotOpenYet(view) && TO_DO.has(run.verificationStatus))
    .sort((a, b) => a.due - b.due);
  const first = open.at(0);
  if (!first) return <Hero icon={Check} tone="bg-success-strong" title="Nothing waiting for you" line="You have no checklists to do right now." />;

  const at = new Date(first.due);
  const when = at.toDateString() === new Date(now).toDateString() ? clockText(at) : `${dayText(at)}, ${clockText(at)}`;
  const subject = open.length === 1 ? 'It' : 'First one';
  return (
    <Hero
      icon={ClipboardCheck}
      tone="bg-solid-checklist"
      title={`${open.length} ${open.length === 1 ? 'checklist' : 'checklists'} to do now`}
      line={first.due < now ? <Late>{subject} was due {when}</Late> : `${subject} is due ${when}`}
      action={{ label: 'Start', to: `/checklists/${first.run.id}` }}
    />
  );
};
