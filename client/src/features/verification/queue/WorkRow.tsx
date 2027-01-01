import { memo } from 'react';
import { dayText } from '../../../lib/dayText';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { RoundIcon } from '../../workPage/RecordDetail';
import { WORK_KIND } from '../../workPage/workKinds';
import { RUN_STATUS } from '../review/runStatus';
import { ScoreText } from '../review/ScoreText';
import { problemsText, type QueueWork } from './queueWork';

const KIND_WORD: Record<QueueWork['kind'], string> = { checklist: 'Checklist', ticket: 'Ticket', delegation: 'Delegation' };

/** "today" or "Thu 31 Dec" */
// eslint-disable-next-line react-refresh/only-export-components
export const doneDay = (since: number, now: number): string => {
  const day = new Date(since);
  return day.toDateString() === new Date(now).toDateString() ? 'today' : dayText(day);
};

interface WorkRowProps {
  work: QueueWork;
  now: number;
  /** Says what kind of work it is, where kinds are listed together. */
  mixed: boolean;
  selected: boolean;
  onOpen: (work: QueueWork) => void;
}

/** One piece of finished work in the queue. A checklist shows its person and score, other work its kind. */
export const WorkRow = memo(function WorkRow({ work, now, mixed, selected, onOpen }: WorkRowProps) {
  const isRun = work.kind === 'checklist';
  const day = doneDay(work.since, now);
  return (
    <PhoneListRow
      id={work.id}
      title={work.title}
      avatar={isRun
        ? <PhoneAvatar name={work.row.instance.submittedByName ?? work.person} status={RUN_STATUS.waiting} />
        : <RoundIcon icon={WORK_KIND[work.kind].icon} tone={WORK_KIND[work.kind].tone} />}
      selected={selected}
      onOpen={() => onOpen(work)}
      end={<ScoreText score={work.score} />}
    >
      <span>
        {[mixed && KIND_WORD[work.kind], work.person, isRun ? day.replace('today', 'Today') : `done ${day}`].filter(Boolean).join(' · ')}
        {work.problems > 0 && <> · <b className="font-semibold whitespace-nowrap text-alert dark:text-danger">{problemsText(work.problems)}</b></>}
      </span>
    </PhoneListRow>
  );
});
