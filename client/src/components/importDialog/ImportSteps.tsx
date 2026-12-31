import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ImportStepsProps {
  steps: readonly string[];
  /** The step being worked on; the number of steps once all are done. */
  current: number;
  /** Two short steps fit on a phone with both names. */
  allNames?: boolean;
}

/** Where someone is in an import, in one line. A phone names only the open step. */
export const ImportSteps = ({ steps, current, allNames = false }: ImportStepsProps) => (
  <ol aria-label="Steps" className="flex items-center gap-2">
    {steps.map((step, i) => {
      const reached = i <= current;
      return (
        <li key={step} aria-current={i === current ? 'step' : undefined} className={cn('flex min-w-0 items-center gap-2', i > 0 && 'flex-1')}>
          {i > 0 && (
            <span className="h-0.5 min-w-3 flex-1 overflow-hidden rounded-full bg-border" aria-hidden="true">
              <span className={cn('block h-full origin-left bg-primary-600 transition-transform duration-300 ease-out motion-reduce:transition-none dark:bg-primary-400', !reached && 'scale-x-0')} />
            </span>
          )}
          <span
            aria-hidden="true"
            className={cn(
              'flex size-6 shrink-0 items-center justify-center rounded-full t-meta font-bold tabular-nums transition-colors duration-200 ease-out',
              reached ? 'bg-primary-700 text-white dark:bg-primary-600' : 'bg-surface-hover text-text-muted',
            )}
          >
            {i < current ? <Check size={14} /> : i + 1}
          </span>
          <span className={cn('whitespace-nowrap t-meta font-display transition-colors duration-200', i === current ? 'font-bold text-text' : cn('font-medium text-text-muted', !allNames && 'max-sm:sr-only'))}>{step}</span>
        </li>
      );
    })}
  </ol>
);
