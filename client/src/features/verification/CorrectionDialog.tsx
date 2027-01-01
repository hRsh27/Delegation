import { useMemo, useState } from 'react';
import { Camera, Check, ChevronDown, Pencil, PencilLine } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button, Modal, SmoothShow, Textarea, ToggleChip } from '../../components';
import { ChoiceButtons, FormChoices } from '../workPage/form/FormFields';
import { EvidenceThumb } from '../checklist/instance/EvidenceThumb';
import { QUICK_REASONS, SEND_BACK_NOTE_MAX, composeSendBackNote, hasItemReason, hasReason, orderedItemReasons, toggleItemReason, toggleReason } from '../checklist/instance/sendBackNote';
import type { ReviewDraft } from './useReviewDraft';
import { peopleNote, peopleToFix, pickDefaults, type CorrectionItem, type SendBackPayload } from './correctionItems';
import { CorrectionPeople } from './CorrectionPeople';

const QUESTION_NOTE_MAX = 200;

const FIX_BY_OPTIONS = [
  { value: '', label: 'No limit' },
  { value: '2', label: '2 hours' },
  { value: '4', label: '4 hours' },
  { value: '24', label: '24 hours' },
] as const;

const FIX_OPTIONS = [
  { value: 'photo', label: 'Photo only', icon: Camera, tone: 'bg-solid-muted' },
  { value: 'redo', label: 'Answer and photo', icon: PencilLine, tone: 'bg-solid-muted' },
] as const;

const questionsText = (n: number) => `${n} ${n === 1 ? 'question' : 'questions'}`;

const sendTo = (names: readonly string[]) => {
  const first = names.map((name) => name.split(' ')[0]);
  return first.length === 0 || first.length > 2 ? 'the team' : first.join(' and ');
};

interface QuestionProps {
  item: CorrectionItem;
  draft: ReviewDraft;
  busy: boolean;
}

/** One question to tick. The pencil opens what the person should be told about it. */
const Question = ({ item, draft, busy }: QuestionProps) => {
  const [editing, setEditing] = useState(false);
  const on = draft.pickedSet.has(item.id);
  const photoOnly = draft.photoOnlySet.has(item.id);
  const note = draft.picked[item.id] ?? '';
  const said = on ? [photoOnly && 'Photo only', note].filter(Boolean).join(' · ') : item.problems.join(' · ');
  const open = on && editing;

  const toggle = () => {
    if (on) draft.togglePicked(item.id);
    else draft.pickWith(item.id, pickDefaults(item));
  };

  return (
    <li className="flex flex-col border-b border-border/50">
      <div className="flex items-center">
        <button
          type="button"
          aria-pressed={on}
          disabled={busy}
          onClick={toggle}
          className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed"
        >
          <span aria-hidden="true" className={cn('flex size-6 shrink-0 items-center justify-center rounded-md border transition-colors duration-150', on ? 'border-transparent bg-alert text-white' : 'border-border-hover bg-surface')}>
            {on && <Check size={16} />}
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="text-sm font-display font-semibold break-words text-text">{item.label}</span>
            {said && <span className="t-meta break-words text-text-muted">{said}</span>}
          </span>
        </button>
        {on && (
          <button
            type="button"
            aria-label={`Change what to fix for: ${item.label}`}
            aria-expanded={open}
            disabled={busy}
            onClick={() => setEditing((v) => !v)}
            className="-mr-2 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-secondary outline-none transition-colors duration-150 hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
        )}
      </div>

      <SmoothShow show={open}>
        <div className="flex flex-col gap-3 pb-3 pl-9">
          {item.photos.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {item.photos.map((img) => <EvidenceThumb key={img.id} image={img} siblings={item.photos} />)}
            </div>
          )}
          {item.people.length > 0 && (
            <CorrectionPeople label={item.label} people={item.people} chosen={peopleToFix(item.people, draft.people[item.id])} disabled={busy} onChange={(ids) => draft.setPeople(item.id, ids)} />
          )}
          {item.canPhotoOnly && (
            <ChoiceButtons
              options={FIX_OPTIONS}
              value={photoOnly ? 'photo' : 'redo'}
              disabled={busy}
              onPick={(next) => { if ((next === 'photo') !== photoOnly) draft.togglePhotoOnly(item.id); }}
            />
          )}
          <div className="flex flex-wrap gap-2" role="group" aria-label={`Reasons for: ${item.label}`}>
            {orderedItemReasons(item.problems).map((reason) => (
              <ToggleChip key={reason} on={hasItemReason(note, reason)} disabled={busy} onClick={() => draft.setItemNote(item.id, toggleItemReason(note, reason, QUESTION_NOTE_MAX))}>
                {reason}
              </ToggleChip>
            ))}
          </div>
          <input
            type="text"
            value={note}
            maxLength={QUESTION_NOTE_MAX}
            disabled={busy}
            onChange={(e) => draft.setItemNote(item.id, e.target.value)}
            placeholder="Say what to fix"
            aria-label={`What to fix for: ${item.label}`}
            className="field-box"
          />
        </div>
      </SmoothShow>
    </li>
  );
};

/** A line that opens more of the sheet. */
const MoreLine = ({ open, label, onClick }: { open: boolean; label: string; onClick: () => void }) => (
  <button
    type="button"
    aria-expanded={open}
    onClick={onClick}
    className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-md border-b border-border/50 text-left text-sm text-text outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
  >
    {label}
    <ChevronDown size={16} aria-hidden="true" className={cn('shrink-0 text-text-muted transition-transform duration-150', open && 'rotate-180')} />
  </button>
);

interface CorrectionDialogProps {
  items: CorrectionItem[];
  assigneeNames: string[];
  draft: ReviewDraft;
  onSend: (payload: SendBackPayload) => void;
  busy?: boolean;
  allowFixBy?: boolean;
}

/** The send-back: tick what to fix, say why, and how soon. With nothing ticked the whole of it goes back, with a note. */
export const CorrectionDialog = ({ items, assigneeNames, draft, onSend, busy = false, allowFixBy = true }: CorrectionDialogProps) => {
  const { picked, pickedIds, pickedSet, photoOnlySet, people, note, fixByHours, sending } = draft;
  const [showRest, setShowRest] = useState(false);
  const [showNote, setShowNote] = useState(false);
  const count = pickedIds.length;

  // Read once per opening, so a question does not jump away when it is unticked.
  const [lead, setLead] = useState<ReadonlySet<string> | null>(null);
  if (sending && !lead) setLead(new Set(items.filter((i) => i.problems.length > 0 || pickedSet.has(i.id)).map((i) => i.id)));
  if (!sending && lead) setLead(null);
  const first = items.filter((i) => lead?.has(i.id));
  const rest = items.filter((i) => !lead?.has(i.id));

  const composed = useMemo(() => {
    const itemById = new Map(items.map((i) => [i.id, i]));
    return composeSendBackNote(note, pickedIds.map((id) => {
      const item = itemById.get(id);
      const who = item ? peopleNote(peopleToFix(item.people, people[id]), item.people.length) : '';
      return { label: item?.label ?? 'Question', note: [who, picked[id]?.trim()].filter(Boolean).join('. ') };
    }));
  }, [items, note, pickedIds, picked, people]);
  const pickedChecks = items.filter((i) => pickedSet.has(i.id) && i.people.length > 0);
  const nobodyChosen = pickedChecks.some((i) => peopleToFix(i.people, people[i.id]).length === 0);
  const over = composed.length - SEND_BACK_NOTE_MAX;
  const problem = over > 0 ? `The notes are ${over} characters too long.` : nobodyChosen ? 'Choose who needs to be checked again.' : null;
  const noteOpen = showNote || count === 0 || note.length > 0;

  const close = () => { if (!busy) draft.setSending(false); };
  const send = () => onSend({
    itemIds: pickedIds,
    note: composed,
    fixByHours: allowFixBy ? fixByHours : null,
    photoOnlyItemIds: pickedIds.filter((id) => photoOnlySet.has(id)),
    submissionIds: pickedChecks.flatMap((i) => peopleToFix(i.people, people[i.id]).map((p) => p.id)),
  });

  return (
    <Modal
      open={sending}
      onClose={close}
      title={`Send back to ${sendTo(assigneeNames)}`}
      description={items.length > 0 ? 'Tick what needs fixing.' : 'Say what needs fixing.'}
      headerClassName="border-b-0 pb-2"
      closeButtonClassName="max-sm:sr-only max-sm:focus-visible:not-sr-only"
      bodyClassName="gap-4"
      footerClassName="border-t-0"
      dirty={count > 0 || note.trim().length > 0}
      footer={(
        <div className="flex w-full flex-col gap-2">
          {problem && <p role="alert" className="t-meta text-alert dark:text-danger">{problem}</p>}
          <div className="flex gap-2 sm:justify-end">
            <Button variant="outline" className="font-display max-sm:hidden" disabled={busy} onClick={close}>Cancel</Button>
            <Button className="font-display max-sm:flex-1" disabled={composed.length === 0 || !!problem} isLoading={busy} onClick={send}>
              {count > 0 ? `Send back ${questionsText(count)}` : items.length > 0 ? 'Send back everything' : 'Send back'}
            </Button>
          </div>
        </div>
      )}
    >
      {items.length > 0 && (
        <ul className="flex flex-col">
          {first.map((item) => <Question key={item.id} item={item} draft={draft} busy={busy} />)}
          {rest.length > 0 && (
            <li>
              <MoreLine open={showRest} label={first.length === 0 ? `Show the ${questionsText(rest.length)}` : `Show the other ${questionsText(rest.length)}`} onClick={() => setShowRest((v) => !v)} />
              <SmoothShow show={showRest}><ul className="flex flex-col">{rest.map((item) => <Question key={item.id} item={item} draft={draft} busy={busy} />)}</ul></SmoothShow>
            </li>
          )}
          {!noteOpen && <li><MoreLine open={false} label="Add a note for all of it" onClick={() => setShowNote(true)} /></li>}
        </ul>
      )}

      {noteOpen && (
        <div className="flex flex-col gap-2">
          <Textarea
            label={count > 0 ? <>Note for all of it <span className="font-normal">(optional)</span></> : 'What needs fixing?'}
            value={note}
            disabled={busy}
            onChange={(e) => draft.setNote(e.target.value)}
            placeholder={count > 0 ? 'Anything else they should know' : 'For example: the photos are from another day'}
            rows={2}
            maxLength={SEND_BACK_NOTE_MAX}
          />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick reasons">
            {QUICK_REASONS.map((reason) => (
              <ToggleChip key={reason} on={hasReason(note, reason)} disabled={busy} onClick={() => draft.setNote(toggleReason(note, reason))}>{reason}</ToggleChip>
            ))}
          </div>
        </div>
      )}

      {allowFixBy && (
        <FormChoices label="Fix by" options={FIX_BY_OPTIONS} value={String(fixByHours ?? '') as (typeof FIX_BY_OPTIONS)[number]['value']} disabled={busy} onPick={(hours) => draft.setFixBy(hours ? Number(hours) : null)} />
      )}
    </Modal>
  );
};
