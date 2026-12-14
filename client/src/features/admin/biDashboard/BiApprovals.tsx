import { AlarmClock, CircleCheck, Clock, Stamp } from 'lucide-react';
import type { ApprovalKind, ApprovalTat } from '../../../api/reports';
import { EmptyState, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import { useStatCountFormat } from '../../../lib/statCount';
import { formatPercent } from '../analytics/analyticsDisplay';
import { BiCard, BiState } from './BiCard';
import { BiFigure } from './BiFigure';
import { BiPill, ScorePill } from './BiPill';
import { MODULE_COLOR, scoreTone } from './biDashboardData';

const KINDS: ApprovalKind[] = ['checklist', 'ticket', 'delegation'];

const hours = (value: number | null) => {
  if (value == null) return 'No data';
  if (value < 1) return `${Math.max(1, Math.round(value * 60))} min`;
  return value < 48 ? `${Math.round(value * 10) / 10} h` : `${Math.round(value / 24)} days`;
};

const skeleton = (
  <div className="grid grid-cols-2 gap-3" role="status" aria-label="Loading approvals">
    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
  </div>
);

interface BiApprovalsProps {
  data?: ApprovalTat;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiApprovals = ({ data, loading, error, onRetry }: BiApprovalsProps) => {
  const count = useStatCountFormat();
  const rate = data?.rate ?? null;
  const empty = !!data && data.met + data.breached + data.pending === 0 && data.waiting.total.now === 0;
  const over = data?.waiting.total.over24h ?? 0;
  const busiest = data ? KINDS.reduce<ApprovalKind | null>((best, k) => (data.waiting[k].now > (best ? data.waiting[best].now : 0) ? k : best), null) : null;
  return (
    <BiCard
      icon={Stamp}
      title="Approvals"
      hint={data ? `Decided within ${data.windowHours} hours counts as on time` : undefined}
      action={data && !empty ? <ScorePill score={rate} suffix="on time" /> : undefined}
    >
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {!data || empty ? (
          <EmptyState icon={Stamp} title="No approvals in this period" description="Approval speed shows once work is sent for a decision." size="compact" />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <BiFigure label="Decided on time" value={formatPercent(rate)} tone={scoreTone(rate)} badge={<BiPill tone="neutral" icon={CircleCheck}>{count(data.decided)} decided</BiPill>} />
              <BiFigure label="Average decision" value={hours(data.avgDecisionHours)} badge={<BiPill tone={data.breached > 0 ? 'bad' : 'good'}>{count(data.breached)} late</BiPill>} />
              <BiFigure label="Waiting now" value={count(data.waiting.total.now)} badge={busiest && <BiPill tone="brand" icon={Clock}>{count(data.waiting[busiest].now)} {MODULE_LABEL[busiest].toLowerCase()}</BiPill>} />
              <BiFigure
                label="Waiting over a day"
                value={count(over)}
                tone={over > 0 ? 'text-danger' : undefined}
                badge={<BiPill tone={over > 0 ? 'bad' : 'good'} icon={AlarmClock}>{over > 0 ? 'Chase these' : 'All clear'}</BiPill>}
              />
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="t-meta flex-1 font-display font-semibold text-text-secondary">By module</span>
                <BiPill tone="good" dot="var(--color-success)">On time</BiPill>
                <BiPill tone="bad" dot="var(--color-danger)">Late</BiPill>
              </div>
              <ul className="flex flex-col gap-3">
                {KINDS.map((kind) => {
                  const k = data.byKind[kind];
                  const total = k.met + k.breached;
                  return (
                    <li key={kind} className="flex min-w-0 items-center gap-2">
                      <span className="flex w-28 shrink-0 items-center gap-1.5">
                        <span className="size-2 shrink-0 rounded-full" style={{ background: MODULE_COLOR[kind] }} aria-hidden />
                        <span className="t-meta font-display font-semibold text-text">{MODULE_LABEL[kind]}</span>
                      </span>
                      <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-surface-hover" role="img" aria-label={`${k.met} on time, ${k.breached} late`}>
                        {total > 0 && <span className="bg-success" style={{ width: `${(k.met / total) * 100}%` }} />}
                        {total > 0 && <span className="bg-danger" style={{ width: `${(k.breached / total) * 100}%` }} />}
                      </div>
                      <BiPill tone="neutral" icon={Clock} className="w-20 justify-center" title="Average time to decide">{hours(data.avgDecisionHoursByKind[kind])}</BiPill>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        )}
      </BiState>
    </BiCard>
  );
};
