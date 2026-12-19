import { Building2, CalendarCheck, CalendarX, Hourglass, UserPlus, Users } from 'lucide-react';
import type { LeaveStats } from '../../../api/leave';
import { Skeleton } from '../../../components';
import { useStatCountFormat } from '../../../lib/statCount';
import { BiCard, BiState } from './BiCard';
import { BiFigure } from './BiFigure';
import { BiPill } from './BiPill';

const skeleton = (
  <div className="grid grid-cols-2 gap-3" role="status" aria-label="Loading people">
    {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
  </div>
);

const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

interface BiPeopleProps {
  leave?: LeaveStats;
  /** People, and departments when there is more than one, with work due in the current view. */
  peopleWithWork?: number;
  departmentsWithWork?: number;
  scopeLabel?: string;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiPeople = ({ leave, peopleWithWork, departmentsWithWork, scopeLabel, loading, error, onRetry }: BiPeopleProps) => {
  const counts = leave?.headcount;
  const count = useStatCountFormat();
  const busiest = leave?.byDepartment.slice(0, 4) ?? [];
  const most = busiest[0]?.personDays ?? 0;
  return (
    <BiCard
      icon={Users}
      title="People and leave"
      hint={scopeLabel ? `${scopeLabel}: headcount today, leave in the period` : 'Headcount today, leave inside the period'}
      action={leave ? <BiPill tone="brand" icon={CalendarCheck}>{days(leave.personDays)} off</BiPill> : undefined}
    >
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <BiFigure
              label="Active people"
              value={counts ? count(counts.active) : '–'}
              badge={counts && <BiPill tone={counts.joinedLast30Days > 0 ? 'good' : 'neutral'} icon={UserPlus}>{counts.joinedLast30Days} new</BiPill>}
            />
            <BiFigure
              label="People with work due"
              value={peopleWithWork != null ? count(peopleWithWork) : '–'}
              badge={departmentsWithWork != null && <BiPill tone="neutral" icon={Building2}>{departmentsWithWork} teams</BiPill>}
            />
            <BiFigure
              label="On leave"
              value={leave ? count(leave.people) : '–'}
              badge={leave && <BiPill tone="brand" icon={CalendarCheck}>{leave.approved} approved</BiPill>}
            />
            <BiFigure
              label="Leave to decide"
              value={leave ? count(leave.pending) : '–'}
              tone={leave && leave.pending > 0 ? 'text-danger' : undefined}
              badge={leave && (leave.pending > 0
                ? <BiPill tone="bad" icon={Hourglass}>Waiting</BiPill>
                : <BiPill tone="good" icon={CalendarX}>{leave.declined} declined</BiPill>)}
            />
          </div>
          {busiest.length > 0 && (
            <div className="flex flex-col gap-3">
              <span className="t-meta font-display font-semibold text-text-secondary">Most days away</span>
              <ul className="flex flex-col gap-3">
                {busiest.map((d) => (
                  <li key={d.id ?? 'none'} className="flex min-w-0 items-center gap-2">
                    <span className="t-meta line-clamp-1 w-28 shrink-0 font-display font-semibold text-text sm:w-36">{d.name}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-hover" aria-hidden>
                      <span className="block h-full rounded-full bg-primary-500" style={{ width: `${most ? (d.personDays / most) * 100 : 0}%` }} />
                    </div>
                    <BiPill tone="neutral" className="w-20 justify-center">{days(d.personDays)}</BiPill>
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
