import { useMemo } from 'react';
import { ChevronDown } from 'lucide-react';
import { Button, InlineError, Skeleton } from '../../../../components';
import { timeAgo } from '../../../../lib/ticketProgress';
import { useNow } from '../../../../lib/useNow';
import { useChecklistRevisionsQuery } from '../../hook';
import { RevisionCard } from './RevisionCard';
import { revisionLabel } from './revisionText';

interface RevisionLogProps {
  definitionId: string;
  /** Known before the log loads, so the count never flashes empty. */
  revisionCount: number;
}

/** How many times a checklist was revised, then one card per save with what it changed, newest first. */
export const RevisionLog = ({ definitionId, revisionCount }: RevisionLogProps) => {
  const now = useNow();
  const { data, isPending, isError, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useChecklistRevisionsQuery(definitionId);
  const entries = useMemo(() => data?.pages.flatMap((page) => page.entries) ?? [], [data]);
  const count = data?.pages[0]?.revisionCount ?? revisionCount;
  const latest = entries.find((entry) => entry.action === 'revised');

  return (
    <section className="flex flex-col gap-3" aria-label="Activity">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-500/10 t-card font-display font-bold tabular-nums text-primary-700 dark:bg-primary-500/20 dark:text-primary-200" aria-hidden="true">
          {count}
        </span>
        <p className="flex min-w-0 flex-1 flex-col">
          <span className="t-card font-display font-semibold text-text">
            <span className="sr-only">{count} </span>
            {revisionLabel(count)}
          </span>
          <span className="break-words t-meta text-text-muted">{latest ? `Last by ${latest.actor.name}, ${timeAgo(latest.at, now)}` : 'Each save shows here'}</span>
        </p>
      </div>

      {isPending && (
        <div className="flex flex-col gap-2" role="status" aria-label="Loading activity">
          {[0, 1, 2].map((n) => (
            <div key={n} className="flex items-center gap-3 rounded-2xl border border-border p-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-32" />
                <Skeleton className="h-3 w-48 max-w-full" />
              </div>
            </div>
          ))}
        </div>
      )}

      {isError && !data && <InlineError message="Couldn't load the activity." onRetry={() => void refetch()} />}

      {entries.length > 0 && (
        <ol className="flex flex-col gap-2">
          {entries.map((entry) => <RevisionCard key={entry.id} entry={entry} />)}
        </ol>
      )}

      {hasNextPage && (
        <Button variant="outline" className="self-center rounded-full" isLoading={isFetchingNextPage} onClick={() => void fetchNextPage()}>
          <ChevronDown aria-hidden="true" />
          Show older
        </Button>
      )}
    </section>
  );
};
