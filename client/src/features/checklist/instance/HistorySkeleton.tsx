import { cn } from '@/lib/utils';
import { PANEL_CLASS, Skeleton } from '../../../components';

/** The three-across cards of a history page while they load. */
export const HistorySkeleton = () => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" role="status" aria-label="Loading history">
    <span className="sr-only">Loading history</span>
    {[0, 1, 2, 3, 4, 5].map(i => (
      <div key={i} className={cn(PANEL_CLASS, 'flex flex-col gap-3 p-3.5 sm:p-4')}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-2 flex-1 min-w-0">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-2/3" />
          </div>
          <Skeleton className="h-7 w-24 rounded-full shrink-0" />
        </div>
        <Skeleton className="h-1.5 w-full rounded-full" />
      </div>
    ))}
  </div>
);
