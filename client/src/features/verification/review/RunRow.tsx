import { memo } from 'react';
import { dayFromKey, dayText, momentText } from '../../../lib/dayText';
import { filledByText } from '../../checklist/standIn';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { PhoneListRow } from '../../tasks/phone/PhoneListRow';
import { problemsText } from '../queue/queueWork';
import type { ChecklistRow } from '../verificationModel';
import { RUN_STATUS, type RunStatus } from './runStatus';
import { ScoreText } from './ScoreText';

/** When a run was sent in, or the day it was for while nobody has. */
// eslint-disable-next-line react-refresh/only-export-components
export const sentText = ({ instance, dayKey, multiDay, periodText }: ChecklistRow, now: number): string =>
  instance.submittedAt ? momentText(new Date(instance.submittedAt), now) : multiDay ? periodText : dayText(dayFromKey(dayKey));

interface RunRowProps {
  row: ChecklistRow;
  /** Heads the row: the person, where the checklist is already named above the list. */
  title: 'person' | 'checklist';
  /** Said under the title, before the problems. */
  line: string;
  status?: RunStatus;
  selected: boolean;
  onOpen: (row: ChecklistRow) => void;
}

/** One sent-in checklist: who did it, what is wrong with it and its score. */
export const RunRow = memo(function RunRow({ row, title, line, status = 'waiting', selected, onOpen }: RunRowProps) {
  const person = filledByText(row.instance, row.assigneeNames);
  const problems = status === 'waiting' ? row.risk.needsLookCount : 0;
  return (
    <PhoneListRow
      id={row.id}
      title={title === 'person' ? person : row.instance.title}
      avatar={<PhoneAvatar name={row.instance.submittedByName ?? row.assigneeNames[0]} status={RUN_STATUS[status]} />}
      selected={selected}
      onOpen={() => onOpen(row)}
      end={status === 'sent_back' || status === 'missed' ? undefined : <ScoreText score={row.risk.compliance} />}
    >
      <span>{line}{problems > 0 && <> · <b className="font-semibold whitespace-nowrap text-alert dark:text-danger">{problemsText(problems)}</b></>}</span>
    </PhoneListRow>
  );
});
