import { ListChecks } from 'lucide-react';
import type { ExplorerRow } from '../../../api/scores';
import { EmptyState, Skeleton } from '../../../components';
import { MODULE_LABEL } from '../../../lib/scoreLabels';
import { useStatCountFormat } from '../../../lib/statCount';
import { BiCard, BiState } from './BiCard';
import { BiPill } from './BiPill';
import { BiRing } from './BiRing';
import { MODULE_COLOR, MODULES, MODULES_FOR, outcomeOf, type BiModule, type Outcome, type PillTone } from './biDashboardData';

const SEGMENTS: { key: keyof Omit<Outcome, 'due'>; label: string; color: string; tone: PillTone }[] = [
  { key: 'onTime', label: 'on time', color: 'var(--color-success)', tone: 'good' },
  { key: 'late', label: 'late', color: 'color-mix(in oklab, var(--color-danger) 45%, var(--color-surface))', tone: 'bad' },
  { key: 'notDone', label: 'not done', color: 'var(--color-danger)', tone: 'bad' },
  { key: 'open', label: 'open', color: 'color-mix(in oklab, var(--color-text-muted) 40%, var(--color-surface))', tone: 'neutral' },
];

const skeleton = (
  <div className="flex flex-col gap-4" role="status" aria-label="Loading the outcomes">
    {MODULES.map((m) => <Skeleton key={m} className="h-20 rounded-xl" />)}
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

const share = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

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
          <ul className="flex flex-1 flex-col justify-around gap-4">
            {rows.map(({ module, outcome }) => {
              // Open items are not yet due, so they sit outside "due": the ring's whole is every item, open ones included.
              const items = outcome.onTime + outcome.late + outcome.notDone + outcome.open;
              const idle = items === 0;
              return (
                <li key={module} className="flex items-center gap-4">
                  <BiRing
                    segments={SEGMENTS.map((s) => ({ key: s.key, value: outcome[s.key], color: s.color }))}
                    size={84}
                    thickness={9}
                    label={idle ? `${MODULE_LABEL[module]}: nothing due` : SEGMENTS.map((s) => `${outcome[s.key]} ${s.label}`).join(', ')}
                  >
                    {idle ? (
                      <span className="t-meta font-display font-semibold text-text-light">–</span>
                    ) : (
                      <>
                        <span className="t-card font-display font-bold tabular-nums text-text">{share(outcome.onTime, outcome.due)}%</span>
                        <span className="t-meta text-text-muted">on time</span>
                      </>
                    )}
                  </BiRing>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <span className="size-2 shrink-0 rounded-full" style={{ background: MODULE_COLOR[module] }} aria-hidden />
                      <span className="t-card flex-1 font-display font-semibold text-text">{MODULE_LABEL[module]}</span>
                      <span className="t-meta tabular-nums text-text-muted">{count(outcome.due)} due</span>
                    </div>
                    {idle ? (
                      <span className="t-meta text-text-muted">Nothing due in this period</span>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {SEGMENTS.filter((s) => outcome[s.key] > 0).map((s) => (
                          <BiPill key={s.key} tone={s.tone} dot={s.color}>{count(outcome[s.key])} {s.label}</BiPill>
                        ))}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={ListChecks} title="Nothing fell due" description="No checklists, tickets or delegations were due in this period." size="compact" />
        )}
      </BiState>
    </BiCard>
  );
};
