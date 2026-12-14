import { ListChecks } from 'lucide-react';
import type { Scores } from '../../../api/scores';
import { EmptyState, LegendChip, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import { useStatCountFormat } from '../../../lib/statCount';
import { BiCard, BiState } from './BiCard';
import { MODULE_COLOR, MODULES, outcomeOf, type Outcome } from './biDashboardData';

const SEGMENTS: { key: keyof Omit<Outcome, 'due'>; label: string; fill: string; color: string }[] = [
  { key: 'onTime', label: 'On time', fill: 'bg-success', color: 'var(--color-success)' },
  { key: 'late', label: 'Late', fill: 'bg-danger/55', color: 'color-mix(in srgb, var(--color-danger) 55%, transparent)' },
  { key: 'notDone', label: 'Not done', fill: 'bg-danger', color: 'var(--color-danger)' },
  { key: 'open', label: 'Still open', fill: 'bg-text-muted/30', color: 'color-mix(in srgb, var(--color-text-muted) 30%, transparent)' },
];

const skeleton = (
  <div className="flex flex-col gap-4" role="status" aria-label="Loading the outcomes">
    {MODULES.map((m) => <Skeleton key={m} className="h-10 rounded-xl" />)}
  </div>
);

interface BiOutcomesProps {
  scores?: Scores;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiOutcomes = ({ scores, loading, error, onRetry }: BiOutcomesProps) => {
  const count = useStatCountFormat();
  const rows = scores ? MODULES.map((m) => ({ module: m, outcome: outcomeOf(scores, m) })) : [];
  const anyDue = rows.some((r) => r.outcome.due > 0);
  return (
    <BiCard icon={ListChecks} title="Where the work ended up" hint="Every item that fell due in the period">
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {anyDue ? (
          <div className="flex flex-col gap-4">
            <ul className="flex flex-col gap-4">
              {rows.map(({ module, outcome }) => (
                <li key={module} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="size-2 shrink-0 rounded-full" style={{ background: MODULE_COLOR[module] }} aria-hidden />
                    <span className="t-card flex-1 font-semibold text-text">{MODULE_LABEL[module]}</span>
                    <span className="t-meta tabular-nums text-text-muted">{count(outcome.due)} due</span>
                  </div>
                  <div
                    className="flex h-3 w-full overflow-hidden rounded-full bg-surface-hover"
                    role="img"
                    aria-label={SEGMENTS.map((s) => `${s.label} ${outcome[s.key]}`).join(', ')}
                  >
                    {outcome.due > 0 && SEGMENTS.map((s) => (
                      outcome[s.key] > 0 && (
                        <span key={s.key} className={s.fill} style={{ width: `${(outcome[s.key] / outcome.due) * 100}%` }} title={`${s.label}: ${outcome[s.key]}`} />
                      )
                    ))}
                  </div>
                  <div className="t-meta flex flex-wrap gap-x-3 gap-y-1 tabular-nums text-text-muted">
                    {SEGMENTS.map((s) => (
                      <span key={s.key}><span className="font-semibold text-text">{count(outcome[s.key])}</span> {s.label.toLowerCase()}</span>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
            <div className="hidden flex-wrap gap-1.5 sm:flex">
              {SEGMENTS.map((s) => <LegendChip key={s.key} color={s.color} label={s.label} />)}
            </div>
          </div>
        ) : (
          <EmptyState icon={ListChecks} title="Nothing fell due" description="No checklists, tickets or delegations were due in this period." size="compact" />
        )}
      </BiState>
    </BiCard>
  );
};
