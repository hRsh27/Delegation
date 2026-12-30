import type { CSSProperties } from 'react';
import { AlertCircle, Check, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface StepItem {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Solid fill of the round icon. */
  tone: string;
  summary: string;
}

interface BuilderStepperProps {
  steps: readonly StepItem[];
  current: number;
  maxReached: number;
  allUnlocked: boolean;
  isStepValid: (index: number) => boolean;
  onSelect: (index: number) => void;
}

type StepState = 'current' | 'done' | 'attention' | 'locked' | 'upcoming';

const STATE_LABEL: Record<StepState, string> = {
  current: 'You are here',
  done: 'Done',
  attention: 'Needs fixing',
  locked: 'Locked until the steps before it are done',
  upcoming: 'Not started',
};

const BOX: Record<StepState, string> = {
  current: 'border-transparent text-white',
  done: 'cursor-pointer border-border/60 text-text hover:border-border-hover',
  attention: 'cursor-pointer border-alert/50 text-text hover:border-alert',
  locked: 'cursor-not-allowed border-border/60 bg-surface-hover/40 text-text-muted',
  upcoming: 'cursor-pointer border-border/60 text-text hover:border-border-hover',
};

const stateOf = (index: number, { current, maxReached, allUnlocked, isStepValid, steps }: BuilderStepperProps): StepState => {
  if (index === current) return 'current';
  const reached = allUnlocked || index <= maxReached;
  if (!reached) return 'locked';
  if (!isStepValid(index)) return 'attention';
  // The last step is a check of the others, so it is never "done" before it is opened.
  return index < steps.length - 1 ? 'done' : 'upcoming';
};

const discTone = (state: StepState, tone: string) => {
  if (state === 'current') return 'bg-white/20';
  if (state === 'attention') return 'bg-alert';
  return state === 'locked' ? 'bg-text-light/50' : tone;
};

/** A phone has no room for six coloured boxes: the open step is navy, finished ones are a green tick, the rest are grey. Each disc is opaque, so the line behind stops at its edge. */
const PHONE_DISC: Record<StepState, string> = {
  current: '@max-lg/steps:bg-transparent',
  done: '@max-lg/steps:bg-success-strong',
  attention: '',
  locked: '@max-lg/steps:bg-surface-hover @max-lg/steps:text-text-light',
  upcoming: '@max-lg/steps:bg-surface-hover @max-lg/steps:text-text-secondary',
};

const Step = ({ step, index, state, onSelect }: { step: StepItem; index: number; state: StepState; onSelect: (index: number) => void }) => {
  const Icon = state === 'attention' ? AlertCircle : step.icon;
  const note = state === 'attention' ? 'Needs fixing' : state === 'locked' ? '' : step.summary;
  return (
    <button
      type="button"
      onClick={() => onSelect(index)}
      disabled={state === 'locked'}
      aria-current={state === 'current' ? 'step' : undefined}
      aria-label={`Step ${index + 1}: ${step.label}. ${STATE_LABEL[state]}`}
      title={note || undefined}
      className={cn(
        'flex h-full min-h-11 w-full min-w-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-1 outline-none transition-colors duration-200 ease-out @max-lg/steps:border-transparent @max-lg/steps:bg-transparent @lg/steps:min-h-12 @lg/steps:py-2',
        'focus-visible:ring-2 focus-visible:ring-primary-500/40 @4xl/steps:flex-row @4xl/steps:justify-start @4xl/steps:gap-2 @4xl/steps:px-2.5',
        BOX[state],
      )}
    >
      <span className={cn('relative flex size-9 shrink-0 items-center justify-center rounded-full text-white transition-colors duration-200 ease-out @lg/steps:size-7', discTone(state, step.tone), PHONE_DISC[state])} aria-hidden="true">
        <Icon className={cn('size-4', state === 'done' && '@max-lg/steps:hidden')} />
        {state === 'done' && <Check className="view-enter size-5 @lg/steps:hidden" />}
        {state === 'done' && (
          <span className="absolute -bottom-1 -right-1 hidden size-4 @lg/steps:flex items-center justify-center rounded-full border-2 border-surface bg-success-strong text-white">
            <Check className="size-2.5" />
          </span>
        )}
      </span>
      <span className="hidden min-w-0 max-w-full flex-col @lg/steps:flex @4xl/steps:text-left" aria-hidden="true">
        <span className="truncate text-sm font-display font-semibold leading-tight">{step.label}</span>
        {note && (
          <span className={cn('hidden truncate t-meta leading-tight @4xl/steps:block', state === 'current' ? 'text-white/80' : state === 'attention' ? 'font-semibold text-danger' : 'text-text-muted')}>
            {note}
          </span>
        )}
      </span>
    </button>
  );
};

const STEP_GLIDE = 'transition-transform duration-[260ms] ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none';

/** What sits behind the steps: the solid shape that glides to the open one and, on a phone, the line that fills up to it. */
const StepTrack = ({ current, count }: { current: number; count: number }) => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ '--step': current, '--steps': count, '--cell': 'calc((100% - (var(--steps) - 1) * var(--step-gap)) / var(--steps))' } as CSSProperties}>
    <span className="absolute inset-x-[calc(var(--cell)/2)] top-1/2 h-0.5 -translate-y-1/2 overflow-hidden rounded-full bg-border @lg/steps:hidden">
      <span className={cn('block h-full origin-left bg-success-strong', STEP_GLIDE)} style={{ transform: `scaleX(${current / (count - 1)})` }} />
    </span>
    <span className={cn('absolute inset-y-0 left-0 flex w-(--cell) translate-x-[calc(var(--step)*(100%+var(--step-gap)))] items-center justify-center', STEP_GLIDE)}>
      <span className="size-9 rounded-full bg-primary-700 dark:bg-primary-600 @lg/steps:size-full @lg/steps:rounded-xl" />
    </span>
  </div>
);

/** One row of steps at every width: plain icons on phones, icon and name on tablets, plus what was filled in on desktop. */
export const BuilderStepper = (props: BuilderStepperProps) => {
  const { steps, current, onSelect } = props;
  const step = steps[current];
  return (
    <nav aria-label="Checklist builder steps" className="@container/steps flex min-w-0 flex-col gap-2">
      <div className="relative [--step-gap:0.375rem] @lg/steps:[--step-gap:0.5rem]">
        <StepTrack current={current} count={steps.length} />
        <ol className="relative grid grid-cols-6 gap-(--step-gap)">
          {steps.map((item, index) => (
            <li key={item.key} className="min-w-0">
              <Step step={item} index={index} state={stateOf(index, props)} onSelect={onSelect} />
            </li>
          ))}
        </ol>
      </div>
      <p className="flex items-center justify-between gap-2 @lg/steps:hidden" aria-live="polite">
        <span key={step.key} className="view-enter t-card font-display font-bold text-text">{step.label}</span>
        <span className="t-meta tabular-nums text-text-muted">Step {current + 1} of {steps.length}</span>
      </p>
    </nav>
  );
};
