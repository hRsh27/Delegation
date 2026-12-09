import { Skeleton, PANEL_CLASS } from '../../../../components';
import { cn } from '@/lib/utils';
import { STEPS } from './builderModel';

export const BuilderSkeleton = ({ embedded }: { embedded: boolean }) => (
  <div className={cn('flex w-full flex-col', !embedded && 'gap-4 pt-1 sm:pt-2.5')} aria-busy="true">
    {!embedded && <Skeleton className="h-4 w-72 max-w-full rounded max-sm:hidden" />}
    <div className={cn('flex flex-col', !embedded && PANEL_CLASS)}>
      <div className="flex flex-col gap-4 border-b border-border/60 px-4 py-4 sm:px-6">
        {!embedded && (
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 shrink-0 rounded-full" />
            <Skeleton className="h-6 w-56 max-w-full rounded" />
          </div>
        )}
        <div className="grid gap-1 sm:gap-2" style={{ gridTemplateColumns: `repeat(${STEPS.length}, minmax(0, 1fr))` }}>
          {STEPS.map((step) => <Skeleton key={step.key} className="h-1 rounded-full sm:h-11 sm:rounded-lg" />)}
        </div>
      </div>
      <div className="flex min-h-80 flex-col gap-4 p-4 sm:p-6">
        <Skeleton className="h-6 w-40 rounded" />
        {['q1', 'q2', 'q3'].map((row) => <Skeleton key={row} className="h-16 w-full rounded-xl" />)}
      </div>
    </div>
  </div>
);
