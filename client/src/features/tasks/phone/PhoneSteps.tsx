import { cn } from '@/lib/utils';

/** The steps of a piece of work, filled up to where it is now. */
export const PhoneSteps = ({ steps, at }: { steps: readonly string[]; at: number }) => (
  <ol aria-label="Steps" className="grid auto-cols-fr grid-flow-col gap-1">
    {steps.map((step, i) => (
      <li key={step} aria-current={i === at ? 'step' : undefined} className="flex min-w-0 flex-col gap-1.5">
        <span className={cn('h-1 rounded-full', i <= at ? 'bg-primary-600' : 'bg-border')} aria-hidden="true" />
        <span className={cn('truncate text-xs', i === at ? 'font-semibold text-text' : 'text-text-light')}>{step}</span>
      </li>
    ))}
  </ol>
);
