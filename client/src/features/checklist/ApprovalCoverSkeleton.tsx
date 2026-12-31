import { Skeleton } from '../../components';

/** As tall as the closed cover card, so the page under it stays where it is. */
export const ApprovalCoverSkeleton = () => (
  <div className="flex items-center gap-3 rounded-2xl border border-border/60 bg-surface p-4 sm:p-5" aria-hidden="true">
    <Skeleton className="size-10 shrink-0 rounded-xl" />
    <Skeleton className="h-4 w-32" />
    <Skeleton className="ml-auto h-9 w-24 rounded-lg pointer-coarse:h-11" />
  </div>
);
