import { useMemo } from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, CountUp, Modal, ResultHero } from '../../../../components';
import { RadialGauge } from '../../../../components/radialGauge/RadialGauge';
import type { ChecklistInstance } from '../../../../api/checklistInstances';
import { complianceToneClass, displayTitle, formatDate, formatDateLocal } from '../../checklistDisplay';
import { isFinishedOnMarks, marksText } from '../../pointsScore';
import { auditResultOf, cutText } from './auditResult';

const SHOWN_CUTS = 3;

interface AuditCompletedDialogProps {
  run: ChecklistInstance;
  open: boolean;
  /** Leaves the audit. */
  onDone: () => void;
  /** Closes the popup and stays on the audit, where an answer can still be changed. */
  onSeeAnswers: () => void;
}

/** Opens once an audit is sent in: what it scored, and where it lost marks. */
export const AuditCompletedDialog = ({ run, open, onDone, onSeeAnswers }: AuditCompletedDialogProps) => {
  const { marks, cut } = useMemo(() => auditResultOf(run), [run]);
  const pct = marks.pct;
  const hidden = cut.length - SHOWN_CUTS;
  return (
    <Modal
      open={open}
      onClose={onDone}
      // The phone's back button leaves the audit, the same as Done.
      closeOnBack={false}
      size="sm"
      icon={<CheckCheck className="size-5" />}
      title="Audit completed"
      description={`${displayTitle(run.title)}, ${run.submittedAt ? formatDateLocal(run.submittedAt) : formatDate(run.periodStart)}`}
      bodyClassName="items-center gap-4"
      footer={(
        <>
          <Button variant="outline" size="md" className="h-11 sm:h-10" onClick={onSeeAnswers}>See answers</Button>
          <Button variant="primary" size="md" className="h-11 sm:h-10" onClick={onDone}>Done</Button>
        </>
      )}
    >
      {pct === null ? (
        <ResultHero title="No marks to count" detail="Every question was not applicable or closed." className="px-0 py-2" />
      ) : (
        <>
          <div className="relative">
            <RadialGauge percent={pct} fromZero size={112} variant="circle" gradientFrom="currentColor" gradientTo="currentColor" ariaLabel={`Scored ${pct}%`} className={complianceToneClass(pct)}>
              <span className="t-stat font-figure font-extrabold" aria-hidden><CountUp value={pct} fromZero decimals={Number.isInteger(pct) ? 0 : 1} />%</span>
            </RadialGauge>
            <span aria-hidden className="absolute bottom-0 right-0 flex size-8 items-center justify-center rounded-full border-2 border-surface bg-success-strong text-white fill-mode-both delay-300 duration-300 ease-out animate-in fade-in zoom-in-50 motion-reduce:animate-none">
              <Check className="size-4" />
            </span>
          </div>
          <div className="flex flex-col items-center gap-0.5 text-center font-display">
            <span className="t-section font-bold tabular-nums text-text">{marksText(marks.earned)} of {marksText(marks.max)} marks</span>
            <span className="t-meta text-text-secondary">{cutText(cut)}</span>
          </div>
        </>
      )}

      {cut.length > 0 && (
        <ul aria-label="Questions that lost marks" className="flex w-full flex-col divide-y divide-border/50 rounded-xl border border-border/60 px-3">
          {cut.slice(0, SHOWN_CUTS).map((question) => (
            <li key={question.id} className="flex items-start justify-between gap-3 py-2 text-sm">
              <span className="line-clamp-2 min-w-0 break-words text-text">{question.number}. {question.label}</span>
              <span className={cn('shrink-0 font-display font-semibold tabular-nums', question.earned > 0 ? 'text-warning' : 'text-danger')}>{marksText(question.earned)}/{marksText(question.max)}</span>
            </li>
          ))}
          {hidden > 0 && <li className="py-2 t-meta text-text-muted">and {hidden} more</li>}
        </ul>
      )}

      <p className="text-center t-meta text-text-muted">
        {isFinishedOnMarks(run) ? 'No approval needed.' : 'It is now waiting for approval.'} You can still change an answer for 30 minutes.
      </p>
    </Modal>
  );
};
