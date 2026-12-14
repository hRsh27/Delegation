import { Users } from 'lucide-react';
import type { LeaveStats } from '../../../api/leave';
import type { OrgCounts } from '../../../api/scores';
import { Skeleton } from '../../../components';
import { useStatCountFormat } from '../../../lib/statCount';
import { cn } from '@/lib/utils';
import { BiCard, BiState } from './BiCard';

const Figure = ({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: string }) => (
  <div className="flex min-w-0 flex-col gap-1 rounded-xl bg-surface-hover/70 p-3">
    <span className="t-meta text-text-muted">{label}</span>
    <span className={cn('t-stat tabular-nums', tone ?? 'text-text')}>{value}</span>
    {note && <span className="t-meta line-clamp-1 text-text-muted">{note}</span>}
  </div>
);

const skeleton = (
  <div className="grid grid-cols-2 gap-3" role="status" aria-label="Loading people">
    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
  </div>
);

interface BiPeopleProps {
  counts?: OrgCounts;
  leave?: LeaveStats;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiPeople = ({ counts, leave, loading, error, onRetry }: BiPeopleProps) => {
  const count = useStatCountFormat();
  const busiest = leave?.byDepartment.slice(0, 4) ?? [];
  const most = busiest[0]?.personDays ?? 0;
  return (
    <BiCard icon={Users} title="People and leave" hint="Headcount today, leave inside the period">
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Figure label="Active people" value={counts ? count(counts.employees.active) : '–'} note={counts ? `${counts.employees.joinedLast30Days} joined in 30 days` : undefined} />
            <Figure label="Stores and teams" value={counts ? `${counts.stores.active} · ${counts.departments.active}` : '–'} note="Stores · departments" />
            <Figure label="On leave" value={leave ? count(leave.people) : '–'} note={leave ? `${count(leave.personDays)} days in all` : undefined} />
            <Figure label="Leave to decide" value={leave ? count(leave.pending) : '–'} note={leave ? `${leave.approved} approved, ${leave.declined} declined` : undefined} tone={leave && leave.pending > 0 ? 'text-danger' : undefined} />
          </div>
          {busiest.length > 0 && (
            <div className="flex flex-col gap-2">
              <h3 className="t-meta font-semibold text-text-secondary">Most days away</h3>
              <ul className="flex flex-col gap-2">
                {busiest.map((d) => (
                  <li key={d.id ?? 'none'} className="flex min-w-0 items-center gap-2">
                    <span className="t-meta line-clamp-1 w-28 shrink-0 text-text sm:w-36">{d.name}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover">
                      <span className="block h-full rounded-full bg-primary-500" style={{ width: `${most ? (d.personDays / most) * 100 : 0}%` }} />
                    </div>
                    <span className="t-meta w-16 shrink-0 text-right tabular-nums text-text-muted">{d.personDays} {d.personDays === 1 ? 'day' : 'days'}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </BiState>
    </BiCard>
  );
};
