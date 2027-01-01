import { Check, Send, ShieldCheck, UserCheck, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDayTime } from '../../lib/dateFormat';
import type { ApprovalStage } from '../../lib/ticketApproval';
import { CARD_INSET_CLASS } from '@/components/card';

type StepState = 'done' | 'current';

export interface ApprovalTrailProps {
  pending: boolean;
  closed: boolean;
  stage: ApprovalStage;
  submittedAt?: string | null;
  hodApprovedAt?: string | null;
  hodName?: string | null;
  hodProgress?: { done: number; total: number } | null;
  finalAt?: string | null;
  finalName?: string | null;
}

interface Step {
  key: string;
  label: string;
  icon: LucideIcon;
  state: StepState;
  detail: string;
}

const shortWhen = (value: string | null | undefined) => (value ? formatDayTime(new Date(value)) : null);

const buildSteps = (p: ApprovalTrailProps): Step[] => {
  const withHead = p.pending && p.stage === 'HOD';
  const heads = withHead && p.hodProgress && p.hodProgress.total > 1 ? p.hodProgress : null;
  return [
    { key: 'work', label: 'Work done', icon: Send, state: 'done', detail: shortWhen(p.submittedAt) ?? 'Handed in' },
    // Older work was approved by the head first and by the PC after.
    ...(p.hodApprovedAt
      ? [{ key: 'hod', label: 'Department head', icon: UserCheck, state: 'done' as const, detail: [p.hodName, shortWhen(p.hodApprovedAt)].filter(Boolean).join(', ') }]
      : []),
    {
      key: 'approval',
      label: p.closed ? 'Approved' : withHead ? 'Department head' : 'PC',
      icon: withHead ? UserCheck : ShieldCheck,
      state: p.closed ? 'done' : 'current',
      detail: p.closed
        ? [p.finalName, shortWhen(p.finalAt)].filter(Boolean).join(', ') || 'Done'
        : heads ? `${heads.done} of ${heads.total} heads approved` : 'Reviewing now',
    },
  ];
};

const TILE: Record<StepState, string> = {
  done: 'bg-success text-white',
  current: 'bg-primary-800 text-white ring-4 ring-primary-500/20',
};

export const ApprovalTrail = (props: ApprovalTrailProps) => {
  if (!props.pending && !props.closed) return null;
  const steps = buildSteps(props);

  return (
    <ol aria-label="Approval progress" className={cn(CARD_INSET_CLASS, 'grid gap-2 p-2.5 sm:p-3', steps.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
      {steps.map((step, index) => {
        const Icon = step.state === 'done' ? Check : step.icon;
        return (
          <li key={step.key} className="relative flex min-w-0 flex-col items-center gap-1.5 text-center" aria-current={step.state === 'current' ? 'step' : undefined}>
            {index > 0 && (
              <span
                aria-hidden="true"
                className="absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 bg-success"
              />
            )}
            <span className={cn('relative z-10 flex size-8 items-center justify-center rounded-full transition-colors duration-200', TILE[step.state])} aria-hidden="true">
              <Icon size={16} strokeWidth={2.5} />
            </span>
            <span className="t-meta font-display font-bold leading-tight text-text">{step.label}</span>
            <span className={cn('t-meta font-display leading-tight', step.state === 'current' ? 'font-semibold text-primary-700 dark:text-primary-300' : 'text-text-muted')}>
              {step.detail}
            </span>
          </li>
        );
      })}
    </ol>
  );
};
