import { useMemo, useState, type ReactNode } from 'react';
import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PhoneCountPills } from '../../tasks/phone/PhoneCountPills';
import { RoundIcon } from '../../workPage/RecordDetail';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';
import { PhotoThumbs } from '../PhotoThumbs';
import { answerLines, type AnswerLine } from './answerLine';

type Show = 'all' | 'problems' | 'fine';

const PILLS: readonly { key: Show; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'problems', label: 'Problems' },
  { key: 'fine', label: 'Fine' },
];

const AnswerRow = ({ line }: { line: AnswerLine }) => (
  <li className="flex flex-col divide-y divide-border/50 border-b border-border/50 last:border-b-0">
    <div className="flex items-start gap-3 px-4 py-3">
      <RoundIcon size="xs" icon={line.problem ? X : Check} tone={line.problem ? 'bg-alert' : 'bg-success-strong'} />
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="text-sm break-words text-text">{line.question}</p>
        <p className={cn('t-meta break-words', line.problem ? 'font-semibold text-alert dark:text-danger' : 'text-text-muted')}>{line.text}</p>
        {line.photos.length > 0 && <PhotoThumbs wide files={line.photos} label={line.question} max={4} className="pt-2" />}
      </div>
    </div>
    {line.note && (
      <div className="ml-13 py-3 pr-4">
        <p className="t-meta text-text-muted">Note from {line.noteFrom}</p>
        <p className="text-sm break-words whitespace-pre-wrap text-text">{line.note}</p>
      </div>
    )}
  </li>
);

/** Every answer on a run, opening on the ones with a problem. `head` names the run above the counts. */
export const AnswerList = ({ items, head }: { items: readonly ChecklistInstanceItem[]; head: ReactNode }) => {
  const lines = useMemo(() => answerLines(items), [items]);
  const problems = lines.filter((line) => line.problem);
  const [show, setShow] = useState<Show>(problems.length > 0 ? 'problems' : 'all');
  const shown = show === 'all' ? lines : show === 'problems' ? problems : lines.filter((line) => !line.problem);
  return (
    <>
      <div className="flex flex-col gap-3 bg-surface px-4 py-3">
        {head}
        <PhoneCountPills
          inset
          label="Show answers"
          items={PILLS}
          counts={{ all: lines.length, problems: problems.length, fine: lines.length - problems.length }}
          countsReady
          active={show}
          alertKey="problems"
          onPick={setShow}
        />
      </div>
      <ul className="bg-surface">
        {shown.map((line) => <AnswerRow key={line.id} line={line} />)}
        {shown.length === 0 && <li className="px-4 py-6 text-center text-sm text-text-muted">{show === 'problems' ? 'No problems here.' : 'Nothing here.'}</li>}
      </ul>
    </>
  );
};
