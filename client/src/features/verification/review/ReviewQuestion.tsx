import { memo } from 'react';
import { Check, ChevronDown, CornerUpLeft, Pencil, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ActionLabel } from '../../../components';
import { clockText } from '../../../lib/dayText';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';
import { ItemMark } from '../../checklist/instance/ItemMark';
import { RaiseTicketAction } from '../../checklist/instance/RaiseTicketAction';
import { ROW_PILL, ROW_PILL_NEUTRAL } from '../../checklist/instance/rowPill';
import { WaiveAction } from '../../checklist/instance/WaiveAction';
import { countsAgainstCompliance } from '../../checklist/checklistCompliance';
import { RoundIcon } from '../../workPage/RecordDetail';
import { PhotoThumbs } from '../PhotoThumbs';
import { shortAnswer } from '../shortAnswer';
import { answerLine } from './answerLine';

interface ReviewQuestionProps {
  item: ChecklistInstanceItem;
  number: number;
  open: boolean;
  /** Nothing left to decide, so only the answer is shown. */
  readOnly: boolean;
  looksRight: boolean;
  picked: boolean;
  canWaive: boolean;
  canRaiseTicket: boolean;
  /** Left out where the answer may not be changed. */
  onEdit?: (id: string) => void;
  onToggle: (id: string) => void;
  onToggleLooksRight: (id: string) => void;
  onTogglePicked: (id: string) => void;
}

/** One question of a review as a plain row. Open, it shows the note, the photos and what can be done about it. */
export const ReviewQuestion = memo(function ReviewQuestion({
  item, number, open, readOnly, looksRight, picked, canWaive, canRaiseTicket, onEdit, onToggle, onToggleLooksRight, onTogglePicked,
}: ReviewQuestionProps) {
  const { problem, text, photos, note } = answerLine(item);
  const wrong = problem && !looksRight;
  const time = item.completedAt && clockText(new Date(item.completedAt));
  const facts = [time, photos.length > 0 && `${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`].filter(Boolean).join(' · ');
  const bodyId = `answer-${item.id}`;
  const showWaive = canWaive && (!!item.waivedAt || countsAgainstCompliance(item));

  return (
    <div id={`item-${item.id}`} tabIndex={-1} role="group" aria-label={item.label} className="flex flex-col scroll-mt-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => onToggle(item.id)}
        className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-left outline-none transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 sm:px-5 [-webkit-tap-highlight-color:transparent]"
      >
        <RoundIcon size="xs" icon={wrong ? X : Check} tone={wrong ? 'bg-alert' : 'bg-success-strong'} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-sm break-words text-text">{number}. {item.label}</span>
          <span className="t-meta break-words text-text-muted">
            {problem && <b className={cn('font-semibold', wrong && 'text-alert dark:text-danger')}>{text}</b>}
            {problem && facts && ' · '}
            {facts}
          </span>
        </span>
        {looksRight
          ? <span className="shrink-0 text-sm font-display font-semibold text-success">Looks right</span>
          : !problem && <span className="max-w-[45%] shrink-0 text-right text-sm font-display font-semibold break-words text-text">{shortAnswer(item)}</span>}
        <ItemMark item={item} />
        <ChevronDown size={16} aria-hidden="true" className={cn('mt-0.5 shrink-0 text-text-muted transition-transform duration-150 ease-out motion-reduce:transition-none', open && 'rotate-180')} />
      </button>
      {open && (
        <div id={bodyId} className="flex flex-col gap-3 pr-4 pb-3 pl-13 sm:pr-5 sm:pl-14">
          {note && <p className="border-l-2 border-border pl-3 text-sm break-words whitespace-pre-wrap text-text-secondary">{note}</p>}
          {photos.length > 0 && <PhotoThumbs wide files={photos} label={item.label} max={4} />}
          {!readOnly && (
            <div role="group" aria-label={`Your check of: ${item.label}`} className="flex flex-wrap items-center gap-2">
              <button type="button" aria-pressed={looksRight} onClick={() => onToggleLooksRight(item.id)} className={cn(ROW_PILL, looksRight ? 'border-success/40 bg-success/10 text-success' : ROW_PILL_NEUTRAL)}>
                <Check size={16} aria-hidden="true" />
                Looks right
              </button>
              <button type="button" aria-pressed={picked} onClick={() => onTogglePicked(item.id)} className={cn(ROW_PILL, picked ? 'border-danger/40 bg-danger/10 text-danger' : ROW_PILL_NEUTRAL)}>
                <CornerUpLeft size={16} aria-hidden="true" />
                {picked ? 'Sending back' : 'Send back'}
              </button>
              {showWaive && <WaiveAction instanceId={item.instanceId} item={item} />}
              {(canRaiseTicket || item.reviewTicketId) && <RaiseTicketAction item={item} canRaise={canRaiseTicket} />}
              {onEdit && (
                <button type="button" onClick={() => onEdit(item.id)} aria-label={`Change the answer: ${item.label}`} title="Change the answer" className={cn(ROW_PILL, ROW_PILL_NEUTRAL)}>
                  <Pencil size={16} aria-hidden="true" />
                  <ActionLabel>Change answer</ActionLabel>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
});
