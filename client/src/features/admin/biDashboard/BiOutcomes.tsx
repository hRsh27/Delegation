import { ListChecks } from 'lucide-react';
import type { ExplorerRow } from '../../../api/scores';
import { EmptyState, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import { useStatCountFormat } from '../../../lib/statCount';
import { BiCard, BiState } from './BiCard';
import { BiPill } from './BiPill';
import { MODULE_COLOR, MODULES, MODULES_FOR, outcomeOf, type BiModule, type Outcome, type PillTone } from './biDashboardData';

const SEGMENTS: { key: keyof Omit<Outcome, 'due'>; label: string; fill: string; dot: string; tone: PillTone }[] = [
  { key: 'onTime', label: 'on time', fill: 'bg-success', dot: 'var(--color-success)', tone: 'good' },
  { key: 'late', label: 'late', fill: 'bg-danger/50', dot: 'color-mix(in srgb, var(--color-danger) 50%, transparent)', tone: 'bad' },
  { key: 'notDone', label: 'not done', fill: 'bg-danger', dot: 'var(--color-danger)', tone: 'bad' },
  { key: 'open', label: 'open', fill: 'bg-text-muted/30', dot: 'color-mix(in srgb, var(--color-text-muted) 45%, transparent)', tone: 'neutral' },
];

const skeleton = (
  <div className="flex flex-col gap-4" role="status" aria-label="Loading the outcomes">
    {MODULES.map((m) => <Skeleton key={m} className="h-16 rounded-xl" />)}
  </div>
);

interface BiOutcomesProps {
  total?: ExplorerRow;
  module: BiModule;
  loading: boolean;
  updating?: boolean;
  error: boolean;
  onRetry: () => void;
}

export const BiOutcomes = ({ total, module, loading, updating, error, onRetry }: BiOutcomesProps) => {
  const count = useStatCountFormat();
  const rows = total ? MODULES_FOR[module].map((m) => ({ module: m, outcome: outcomeOf(total[m]) })) : [];
  const totalDue = rows.reduce((sum, r) => sum + r.outcome.due, 0);
  return (
    <BiCard
      icon={ListChecks}
      title="Where the work ended up"
      hint="Every item that fell due in the period"
      action={totalDue > 0 ? <BiPill tone="brand">{count(totalDue)} due</BiPill> : undefined}
      updating={updating}
    >
      <BiState loading={loading} error={error} onRetry={onRetry} skeleton={skeleton}>
        {totalDue > 0 ? (
          <ul className="flex flex-col gap-4">
            {rows.map(({ module, outcome }) => (
              <li key={module} className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <span className="size-2 shrink-0 rounded-full" style={{ background: MODULE_COLOR[module] }} aria-hidden />
                  <span className="t-card flex-1 font-display font-semibold text-text">{MODULE_LABEL[module]}</span>
                  <span className="t-meta tabular-nums text-text-muted">{count(outcome.due)} due</span>
                </div>
                <div
                  className="flex h-2.5 w-full overflow-hidden rounded-full bg-surface-hover"
                  role="img"
                  aria-label={SEGMENTS.map((s) => `${outcome[s.key]} ${s.label}`).join(', ')}
                >
                  {outcome.due > 0 && SEGMENTS.map((s) => (
                    outcome[s.key] > 0 && (
                      <span key={s.key} className={`${s.fill} transition-[width] duration-250 ease-out motion-reduce:transition-none`} style={{ width: `${(outcome[s.key] / outcome.due) * 100}%` }} />
                    )
                  ))}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {SEGMENTS.filter((s) => outcome[s.key] > 0 || s.key === 'onTime').map((s) => (
                    <BiPill key={s.key} tone={s.tone} dot={s.dot}>{count(outcome[s.key])} {s.label}</BiPill>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={ListChecks} title="Nothing fell due" description="No checklists, tickets or delegations were due in this period." size="compact" />
        )}
      </BiState>
    </BiCard>
  );
};
