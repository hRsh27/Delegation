import { Stamp } from 'lucide-react';
import type { ApprovalKind, ApprovalTat } from '../../../api/reports';
import { EmptyState, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import { useStatCountFormat } from '../../../lib/statCount';
import { cn } from '@/lib/utils';
import { formatPercent } from '../analytics/analyticsDisplay';
import { BiCard, BiState } from './BiCard';
import { scoreTone } from './biDashboardData';

const KINDS: ApprovalKind[] = ['checklist', 'ticket', 'delegation'];

const hours = (value: number | null) => {
  if (value == null) return 'No data';
  if (value < 1) return `${Math.max(1, Math.round(value * 60))} min`;
  return value < 48 ? `${Math.round(value * 10) / 10} h` : `${Math.round(value / 24)} days`;
};

const Figure = ({ label, value, tone }: { label: string; value: string; tone?: string }) => (
  <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-surface-hover/70 p-3">
    <span className="t-meta text-text-muted">{label}</span>
    <span className={cn('t-stat tabular-nums', tone ?? 'text-text')}>{value}</span>
  </div>
);

const skeleton = (
  <div className="grid grid-cols-2 gap-3" role="status" aria-label="Loading approvals">
    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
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
  return (
    <BiCard icon={Stamp} title="Approvals" hint={data ? `Decided within ${data.windowHours} hours counts as on time` : undefined}>
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {!data || empty ? (
          <EmptyState icon={Stamp} title="No approvals in this period" description="Approval speed shows once work is sent for a decision." size="compact" />
        ) : (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-3">
              <Figure label="Decided on time" value={formatPercent(rate)} tone={scoreTone(rate)} />
              <Figure label="Average decision" value={hours(data.avgDecisionHours)} />
              <Figure label="Waiting now" value={count(data.waiting.total.now)} />
              <Figure label="Waiting over a day" value={count(data.waiting.total.over24h)} tone={data.waiting.total.over24h > 0 ? 'text-danger' : undefined} />
            </div>
            <div className="flex flex-col gap-2">
            <div className="t-meta flex items-center gap-2 text-text-muted">
              <span className="w-24 shrink-0 font-semibold text-text-secondary">By module</span>
              <span className="flex flex-1 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-success" aria-hidden />On time</span>
                <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-danger" aria-hidden />Late</span>
              </span>
              <span className="w-20 shrink-0 text-right">Average</span>
            </div>
            <ul className="flex flex-col gap-2">
              {KINDS.map((kind) => {
                const k = data.byKind[kind];
                const total = k.met + k.breached;
                return (
                  <li key={kind} className="flex min-w-0 items-center gap-2">
                    <span className="t-meta w-24 shrink-0 font-semibold text-text-secondary">{MODULE_LABEL[kind]}</span>
                    <div className="flex h-2 flex-1 overflow-hidden rounded-full bg-surface-hover" role="img" aria-label={`${k.met} on time, ${k.breached} late`}>
                      {total > 0 && <span className="bg-success" style={{ width: `${(k.met / total) * 100}%` }} />}
                      {total > 0 && <span className="bg-danger" style={{ width: `${(k.breached / total) * 100}%` }} />}
                    </div>
                    <span className="t-meta w-20 shrink-0 text-right tabular-nums text-text-muted">{hours(data.avgDecisionHoursByKind[kind])}</span>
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
