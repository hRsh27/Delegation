import type { ReactNode } from 'react';
import { ArrowDown, Camera, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, ChecklistProgressBar, PANEL_CLASS, RollingCount } from '../../../../components';
import { ChecklistSubmitButton, ChecklistSubmitError } from '../ChecklistSubmitBar';
import type { SubmitRun } from './useSubmitRun';
import type { FillProgress, PhotosMissing } from './fillProgress';

interface FillBottomBarProps {
  progress: FillProgress;
  canSubmit: boolean;
  resubmit: boolean;
  submit: SubmitRun;
  onNext?: () => void;
  onGoToPhoto?: (id: string) => void;
  late?: ReactNode;
  selfCompleteAll?: ReactNode;
  /** Undo and Redo, for a run whose header does not stay on screen. */
  history?: ReactNode;
}

export const PhotosMissingBadge = ({ missing, onGoTo, className }: { missing: PhotosMissing; onGoTo?: (id: string) => void; className?: string }) => {
  const { count, firstId } = missing;
  if (count === 0) return null;
  const label = count === 1 ? '1 photo still needed' : `${count} photos still needed`;

  if (!onGoTo || !firstId) {
    return (
      <span className={cn('inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-danger/40 px-3 t-meta font-display font-semibold text-danger sm:min-h-9', className)}>
        <Camera className="size-3.5 shrink-0" aria-hidden />
        {label}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onGoTo(firstId)}
      aria-label={`${label}. Go to the first one.`}
      className={cn(
        'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-danger/40 px-3 t-meta font-display font-semibold text-danger outline-none',
        'transition-[color,background-color,border-color,scale] duration-200 ease-in-out hover:border-danger hover:bg-danger/10 focus-visible:ring-2 focus-visible:ring-danger/40 active:scale-[0.985] sm:min-h-9',
        className,
      )}
    >
      <Camera className="size-3.5 shrink-0" aria-hidden />
      {label}
      <ArrowDown className="size-4 shrink-0" aria-hidden />
    </button>
  );
};

export const FillProgressText = ({ progress, className }: { progress: FillProgress; className?: string }) => {
  const { done, total, left, overdue, people, photosMissing } = progress;
  return (
    <p className={cn('min-w-0 t-card font-display font-semibold text-text tabular-nums', className)}>
      {left === 0 && photosMissing.count > 0 ? (
        <span data-tally="" className="text-text">All {total} answered</span>
      ) : left === 0 ? (
        <span data-tally="" className="inline-flex items-center gap-1.5 text-success"><CheckCheck className="tick-in size-4 shrink-0" aria-hidden /> {total === 0 ? 'All not applicable' : `All ${total} done`}</span>
      ) : (
        <>
          <span data-tally="" className={cn('inline-block', overdue ? 'text-danger' : 'text-text')}><RollingCount value={left} /> left</span>
          <span className="t-meta font-medium text-text-muted"> of {total}</span>
        </>
      )}
      {people && (
        <span className="block t-meta font-medium text-text-muted">People <span className="max-[359px]:sr-only">checked</span> {people.done} of {people.total}</span>
      )}
      <span className="sr-only">{done} done.</span>
    </p>
  );
};

export const FillBottomBar = ({ progress, canSubmit, resubmit, submit, onNext, onGoToPhoto, late, selfCompleteAll, history }: FillBottomBarProps) => (
  <div
    data-sticky-foot=""
    className={cn(
      PANEL_CLASS,
      'app-bottom-chrome sticky bottom-[max(0.75rem,var(--safe-bottom))] z-20 flex flex-col gap-2 bg-surface px-3 py-2.5 lg:hidden',
      submit.failed && 'border-danger/40',
    )}
  >
    <ChecklistSubmitError submit={submit} />
    <PhotosMissingBadge missing={progress.photosMissing} onGoTo={onGoToPhoto} className="w-full justify-center" />
    <div className="hidden sm:block">
      <ChecklistProgressBar done={progress.done} total={progress.total} tone={progress.overdue ? 'danger' : 'auto'} bare thin />
    </div>
    <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-2 sm:gap-x-3">
      <FillProgressText progress={progress} className="min-w-16 flex-1" />
      {late}
      {history}
      {canSubmit || submit.sending ? (
        <ChecklistSubmitButton submit={submit} resubmit={resubmit} className="view-enter shrink-0" />
      ) : progress.left > 0 && onNext ? (
        <Button variant="primary" size="md" className="h-11 shrink-0 font-display" onClick={onNext}>
          Next
          <ArrowDown size={16} aria-hidden />
        </Button>
      ) : null}
    </div>
    {selfCompleteAll && <div className="hidden pt-0.5 sm:block">{selfCompleteAll}</div>}
  </div>
);
