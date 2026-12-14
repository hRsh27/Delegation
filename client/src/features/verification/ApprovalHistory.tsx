import { memo, useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { History, ListChecks, RotateCcw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { timeAgo } from '@/lib/ticketProgress';
import { useSharedNow } from '@/lib/useSharedNow';
import { Button, EmptyState, InlineError, PeriodStepper, useConfirm, ApprovalStatusChip, ViewToggle, type ViewTab } from '../../components';
import { TABLE_FRAME_CLASS, TH_CLASS, TD_CLASS, TD_STICKY_CLASS, TH_CORNER_CLASS, TableSkeleton } from '../../components/dataTable';
import { useCanReopen } from '../checklist/instance/useCanReopen';
import { useReopenApprovalMutation } from '../checklist/hook';
import { PeriodTabControl } from '../dashboard/PeriodTabControl';
import { PERIOD_LABEL } from '../dashboard/scorePeriods';
import { usePeriodWindow } from '../dashboard/usePeriodWindow';
import { useApprovalHistoryQuery, type ChecklistDecision } from './useChecklistDecisions';
import { DecisionCard, type DecisionItemProps } from './DecisionCard';
import { ACTION_CHIP, FULL_DATE, initialsOf, parseAt, sentBackLabelOf, statusKeyOf, whenLabelOf } from './decisionDisplay';

type HistoryView = 'cards' | 'table';

// Phones always get cards: a seven-column table cannot be read at 375px, so the toggle hides there.
const VIEW_TABS: ViewTab<HistoryView>[] = [
  { key: 'cards', label: 'Cards' },
  { key: 'table', label: 'Table', mobileHidden: true },
];

const CELL = cn(TD_CLASS, 'border-t border-border/60 transition-colors duration-200 ease-out group-hover:bg-surface-hover');
const DASH = <span className="text-text-light">-</span>;

const DecisionRow = memo(function DecisionRow({ decision, canReopen, reopening, now, onReopen }: DecisionItemProps) {
  const { isLatest } = decision;
  const chip = ACTION_CHIP[decision.action];
  const at = parseAt(decision.at);
  const who = decision.actorName?.trim() || null;
  const sentBack = sentBackLabelOf(decision);

  return (
    <tr className={cn('group', !isLatest && 'text-text-muted')}>
      {/* Sticky cells need an opaque background and border-separate row dividers, or scrolled
          content shows through and the frozen column loses its lines. */}
      <th scope="row" className={cn(CELL, TD_STICKY_CLASS, 'min-w-56 max-w-80 text-left font-normal shadow-[6px_0_6px_-6px_rgb(0_0_0/0.18)]')}>
        <div className="flex min-w-0 flex-col gap-0.5">
          <Link
            to={`/checklists/${decision.instanceId}`}
            className="t-card font-display font-semibold leading-snug line-clamp-2 break-words text-text rounded-sm underline-offset-2 outline-none transition-colors duration-200 hover:underline focus-visible:ring-2 focus-visible:ring-primary-500/40"
          >
            {decision.title}
          </Link>
          {decision.storeName && <span className="t-meta text-text-muted break-words">{decision.storeName}</span>}
        </div>
      </th>

      <td className={CELL}>
        <div className="flex flex-col items-start gap-1">
          <ApprovalStatusChip status={statusKeyOf(decision.action)} label={chip.label} title={chip.label} />
          {!isLatest && (
            <span title="A newer decision on this checklist replaced this one" className="inline-flex items-center gap-1 t-meta text-text-muted">
              <History className="size-3" aria-hidden />
              Replaced
            </span>
          )}
        </div>
      </td>

      <td className={cn(CELL, 'whitespace-nowrap')}>
        {who ? (
          <span className="flex items-center gap-2">
            <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-500/15 t-meta font-display font-bold text-primary-700 dark:text-primary-300">
              {initialsOf(who)}
            </span>
            <span className="font-semibold text-text">{who}</span>
          </span>
        ) : DASH}
      </td>

      <td className={cn(CELL, 'whitespace-nowrap tabular-nums')}>
        {at ? (
          <time dateTime={at.toISOString()} title={FULL_DATE.format(at)} className="flex flex-col">
            <span className="font-semibold text-text">{whenLabelOf(at, now)}</span>
            <span className="text-text-muted">{timeAgo(decision.at, now)}</span>
          </time>
        ) : DASH}
      </td>

      <td className={cn(CELL, 'whitespace-nowrap')}>
        {sentBack ? (
          <span title={sentBack} className="inline-flex items-center gap-1.5 rounded-full bg-alert px-2 py-0.5 font-semibold text-white tabular-nums">
            <ListChecks className="size-3" aria-hidden />
            {decision.itemCount}
          </span>
        ) : DASH}
      </td>

      <td className={cn(CELL, 'min-w-48 max-w-96')}>
        {decision.note ? <span title={decision.note} className="line-clamp-2 break-words text-text-secondary">{decision.note}</span> : DASH}
      </td>

      <td className={cn(CELL, 'text-right')}>
        {canReopen && decision.action === 'APPROVE' && (
          <Button
            size="sm"
            variant="outline"
            className="pointer-coarse:h-11"
            aria-label={`Reopen ${decision.title}`}
            isLoading={reopening}
            onClick={() => onReopen(decision)}
          >
            {!reopening && <RotateCcw size={14} aria-hidden />}
            Reopen
          </Button>
        )}
      </td>
    </tr>
  );
});

type HistoryPeriod = 'day' | 'week' | 'month';
const HISTORY_PERIODS: readonly HistoryPeriod[] = ['day', 'week', 'month'];

const decidedText = (count: number) => `${count} ${count === 1 ? 'decision' : 'decisions'}`;

interface ApprovalHistoryProps {
  waitingIds?: ReadonlySet<string>;
}

/** Every approval and send-back in a day, week or month, with arrows to go back through earlier ones. */
export const ApprovalHistory = ({ waitingIds }: ApprovalHistoryProps) => {
  const { scope, setScope, win, isPast, stepper } = usePeriodWindow<HistoryPeriod>('week');
  const { data, isPending, isError, isPlaceholderData, refetch, hasNextPage, isFetchingNextPage, fetchNextPage } = useApprovalHistoryQuery(win);
  const canReopen = useCanReopen();
  const confirm = useConfirm();
  const reopen = useReopenApprovalMutation();
  const { mutate } = reopen;
  const now = useSharedNow();
  const [view, setView] = useState<HistoryView>('cards');

  const decisions = useMemo(() => data?.pages.flatMap((page) => page.data) ?? [], [data]);
  const totals = data?.pages[0]?.meta;

  const onReopen = useCallback(async (decision: ChecklistDecision) => {
    const ok = await confirm({
      title: 'Reopen this approval?',
      description: `"${decision.title}" goes back to the waiting list so it can be reviewed again.`,
      confirmLabel: 'Reopen',
    });
    if (ok) mutate(decision.instanceId);
  }, [confirm, mutate]);

  const itemProps = (d: ChecklistDecision): DecisionItemProps => ({
    decision: d,
    canReopen: canReopen && d.isLatest && d.isApprovedNow && !waitingIds?.has(d.instanceId),
    reopening: reopen.isPending && reopen.variables === d.instanceId,
    now,
    onReopen,
  });

  const header = (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="t-section font-display font-bold text-text">Approval history</h2>
          {!!totals?.total && (
            <span className="flex flex-wrap items-center gap-1.5 t-meta font-semibold tabular-nums">
              <span className="rounded-full bg-success/15 px-2 py-0.5 text-success">{totals.approved} approved</span>
              {totals.sentBack > 0 && <span className="rounded-full bg-alert px-2 py-0.5 text-white">{totals.sentBack} sent back</span>}
            </span>
          )}
        </div>
        {decisions.length > 0 && (
          <ViewToggle tabs={VIEW_TABS} value={view} onChange={setView} storageKey="view:approval-history" shortcuts={false} />
        )}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
        <PeriodTabControl value={scope} options={HISTORY_PERIODS} labels={PERIOD_LABEL} onChange={setScope} className="sm:w-auto" fill />
        <PeriodStepper {...stepper} />
      </div>
    </div>
  );

  let body;
  if (isError && !data) {
    body = <InlineError message="We couldn't load the approval history. Check your connection and try again." onRetry={() => void refetch()} />;
  } else if (isPending) {
    body = <TableSkeleton rows={4} label="Loading approval history" />;
  } else if (decisions.length === 0) {
    body = (
      <EmptyState
        icon={History}
        title={isPast ? `No decisions in ${win.label}` : 'No decisions here yet'}
        description={isPast ? 'Nothing was approved or sent back then. Use the arrows to look at another time.' : 'Approved and sent back checklists show up here as you work through the pending list above.'}
      />
    );
  } else {
    body = (
      <div className={cn('flex flex-col gap-3 transition-opacity duration-200 ease-out', isPlaceholderData && 'opacity-60')} aria-busy={isPlaceholderData}>
        {isError && <InlineError message="Showing the last list we loaded. The refresh failed." onRetry={() => void refetch()} />}

        {/* A saved Table choice still reads on a phone: below sm the cards show instead. */}
        <ul aria-label={`Approval history, ${win.label}`} className={cn('grid gap-3 sm:grid-cols-2 xl:grid-cols-3', view === 'table' && 'sm:hidden')}>
          {decisions.map((d) => <DecisionCard key={d.id} {...itemProps(d)} />)}
        </ul>

        {view === 'table' && (
          <div className={cn(TABLE_FRAME_CLASS, 'hidden sm:block max-h-[min(70svh,36rem)]')}>
            <table className="w-full min-w-[56rem] border-separate border-spacing-0 text-left">
              <caption className="sr-only">Approval history, {win.label}</caption>
              <thead>
                <tr>
                  <th scope="col" className={cn(TH_CLASS, TH_CORNER_CLASS)}>Checklist</th>
                  <th scope="col" className={TH_CLASS}>Result</th>
                  <th scope="col" className={TH_CLASS}>Decided by</th>
                  <th scope="col" className={TH_CLASS}>When</th>
                  <th scope="col" className={TH_CLASS}>Sent back</th>
                  <th scope="col" className={TH_CLASS}>Note</th>
                  <th scope="col" className={TH_CLASS}><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody>
                {decisions.map((d) => <DecisionRow key={d.id} {...itemProps(d)} />)}
              </tbody>
            </table>
          </div>
        )}

        {hasNextPage && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="t-meta tabular-nums text-text-muted">Showing {decisions.length} of {decidedText(totals?.total ?? decisions.length)}</span>
            <Button variant="outline" size="sm" className="pointer-coarse:h-11" isLoading={isFetchingNextPage} onClick={() => void fetchNextPage()}>Show more</Button>
          </div>
        )}
      </div>
    );
  }

  return (
    <section className="flex min-w-0 flex-col gap-3" aria-label="Approval history">
      {header}
      {body}
    </section>
  );
};
