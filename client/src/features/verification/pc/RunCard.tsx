import { memo, useMemo } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../../../components';
import { useIsPhone } from '../../../lib/useMediaQuery';
import { haptic } from '../../../lib/haptics';
import { clockText } from '../../../lib/dayText';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { VeryCriticalChip } from '../../checklist/instance/VeryCriticalChip';
import { CorrectionDialog } from '../CorrectionDialog';
import { pickDefaults, runCorrectionItems, type SendBackPayload } from '../correctionItems';
import { problemsText } from '../queue/queueWork';
import type { RunWork } from '../review/checklistGroups';
import { RUN_STATUS } from '../review/runStatus';
import { ScoreText } from '../review/ScoreText';
import { issueLabel } from '../runFacts';
import { useReviewDraft } from '../useReviewDraft';
import { WaitedText } from './WaitedText';
import { CARD_CLASS } from '@/components/card';

interface RunCardProps {
  work: RunWork;
  now: number;
  onOpen: (work: RunWork) => void;
  onApprove: (work: RunWork) => void;
  onSendBack: (work: RunWork, payload: SendBackPayload) => void;
}

/** A sent-in checklist with its decision on it: a card on a wide screen, a row on a phone. Approve is solid only when nothing is wrong. */
export const RunCard = memo(function RunCard({ work, now, onOpen, onApprove, onSendBack }: RunCardProps) {
  const isPhone = useIsPhone();
  const { row, title, person, problems } = work;
  const { instance, risk, storeName, assigneeNames } = row;
  const draft = useReviewDraft(row.id);
  const corrections = useMemo(() => runCorrectionItems(instance.items), [instance.items]);
  const startSendBack = () => draft.startWith(corrections.filter((item) => item.problems.length > 0).map((item) => [item.id, pickDefaults(item)]));

  const time = instance.submittedAt && clockText(new Date(instance.submittedAt));
  const issue = problems > 0 ? problemsText(problems) : risk.clean ? null : issueLabel(risk);
  const avatar = <PhoneAvatar name={instance.submittedByName ?? assigneeNames[0]} status={RUN_STATUS.waiting} />;
  const buttonSize = 'h-11 min-w-0 flex-1 font-display sm:h-9 sm:pointer-coarse:h-11';
  const buttons = (
    <>
      <Button variant="outline" aria-label={`Send back: ${title}`} className={buttonSize} onClick={startSendBack}>Send back</Button>
      <Button
        variant={risk.clean ? 'success' : 'outline'}
        aria-label={`Approve: ${title}`}
        className={cn(buttonSize, !risk.clean && 'text-success hover:text-success')}
        onClick={() => { haptic('tap'); onApprove(work); }}
      >
        {!isPhone && <Check aria-hidden="true" />}
        Approve
      </Button>
    </>
  );
  const dialog = <CorrectionDialog items={corrections} assigneeNames={assigneeNames} draft={draft} onSend={(payload) => onSendBack(work, payload)} />;

  if (isPhone) {
    return (
      <>
        <PhoneListRow id={row.id} title={title} avatar={avatar} onOpen={() => onOpen(work)} end={<ScoreText score={risk.compliance} />} buttons={buttons}>
          {instance.isVeryCritical && <VeryCriticalChip className="w-fit" />}
          <span>{[person, time].filter(Boolean).join(' · ')}{issue && <> · <b className="font-semibold whitespace-nowrap text-alert dark:text-danger">{issue}</b></>}</span>
          <WaitedText since={work.since} now={now} />
        </PhoneListRow>
        {dialog}
      </>
    );
  }

  return (
    <li className={cn(CARD_CLASS, 'flex min-w-0 flex-col gap-3 p-4')}>
      <button
        type="button"
        onClick={() => onOpen(work)}
        className="flex min-w-0 cursor-pointer items-start gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
      >
        {avatar}
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="line-clamp-2 t-card font-display font-semibold break-words text-text">{title}</span>
          {instance.isVeryCritical && <VeryCriticalChip className="w-fit" />}
          <span className="t-meta break-words text-text-muted">{[person, storeName, time].filter(Boolean).join(' · ')}</span>
          <span className="pt-1 t-meta break-words text-text-muted">
            <b className={cn('font-semibold', issue ? 'text-alert dark:text-danger' : 'text-success')}>{issue ?? 'No problems'}</b> · {row.deptName}
          </span>
          <WaitedText since={work.since} now={now} />
        </span>
        <ScoreText score={risk.compliance} />
      </button>
      <div className="mt-auto flex gap-2">{buttons}</div>
      {dialog}
    </li>
  );
});
