import { useState, type ReactNode } from 'react';
import { Check, Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';
import { haptic } from '../../lib/haptics';
import { Button } from '../button';
import { Modal } from '../modal';
import { NOTE_FIELD_CLASS } from '../textarea';

const MAX_REASON = 1000;

interface ReasonSheetProps {
  title: string;
  description: string;
  reasons: readonly string[];
  confirmLabel: string;
  /** The way out on a wide screen, where both buttons sit at the end. */
  cancelLabel?: string;
  /** The row that opens the text field. */
  ownLabel?: string;
  placeholder?: string;
  tone?: 'primary' | 'danger';
  minLength?: number;
  maxLength?: number;
  /** Lets the person confirm without picking anything. */
  optional?: boolean;
  isSubmitting?: boolean;
  /** Sits under the reasons, such as a file picker. */
  attachments?: ReactNode;
  /** Something besides the reason would be lost on closing, such as chosen files. */
  dirty?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

const ROW_CLASS =
  'flex min-h-12 w-full cursor-pointer items-center gap-3 py-2 pr-5 text-left text-base text-text outline-none transition-colors duration-150 ease-out active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]';

/** The phone popup for a change that needs a reason: tap one, or write it, then press the one button. */
export const ReasonSheet = ({
  title, description, reasons, confirmLabel, cancelLabel = 'Cancel', ownLabel = 'Something else', placeholder = 'Say it in a few words',
  tone = 'primary', minLength = 1, maxLength = MAX_REASON, optional = false, isSubmitting = false, attachments, dirty = false, onCancel, onConfirm,
}: ReasonSheetProps) => {
  const [picked, setPicked] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [own, setOwn] = useState('');

  const reason = writing ? own.trim() : picked ?? '';
  const ready = reason ? reason.length >= minLength : optional;

  const pick = (next: string) => {
    haptic('tap');
    setWriting(false);
    setPicked(next);
  };

  return (
    <Modal
      open
      onClose={() => { if (!isSubmitting) onCancel(); }}
      dirty={dirty || (writing && !!own.trim())}
      title={title}
      description={description}
      closeButtonClassName="max-sm:sr-only max-sm:focus-visible:not-sr-only"
      headerClassName="border-b-0 pb-2"
      bodyClassName="gap-0 px-0 py-0"
      footerClassName="border-t-0"
      footer={(
        <>
          <Button variant="outline" className="font-display max-sm:hidden" disabled={isSubmitting} onClick={onCancel}>{cancelLabel}</Button>
          <Button
            variant={tone}
            className="font-display max-sm:h-11 max-sm:w-full max-sm:text-base"
            disabled={!ready}
            isLoading={isSubmitting}
            onClick={() => { if (tone === 'danger') haptic('warning'); onConfirm(reason); }}
          >
            {confirmLabel}
          </Button>
        </>
      )}
    >
      <div role="radiogroup" aria-label={title} className="flex flex-col pl-5">
        {reasons.map((label) => {
          const on = !writing && picked === label;
          return (
            <button key={label} type="button" role="radio" aria-checked={on} onClick={() => pick(label)} className={cn(ROW_CLASS, 'border-b border-border/50', on && 'font-semibold')}>
              <span className="min-w-0 flex-1 break-words">{label}</span>
              {on && <Check size={18} className="shrink-0 text-primary-600 dark:text-primary-300" aria-hidden="true" />}
            </button>
          );
        })}
        <button type="button" role="radio" aria-checked={writing} onClick={() => { haptic('tap'); setWriting(true); }} className={cn(ROW_CLASS, writing ? 'font-semibold' : 'text-text-muted')}>
          <Pencil size={16} className="shrink-0" aria-hidden="true" />
          <span className="min-w-0 flex-1">{ownLabel}</span>
          {writing && <Check size={18} className="shrink-0 text-primary-600 dark:text-primary-300" aria-hidden="true" />}
        </button>
        {writing && (
          <div className="flex flex-col gap-1.5 pr-5 pb-1">
            <textarea
              autoFocus
              value={own}
              onChange={(e) => setOwn(e.target.value)}
              rows={2}
              maxLength={maxLength}
              aria-label={ownLabel}
              placeholder={placeholder}
              className={cn(NOTE_FIELD_CLASS, 'max-h-40 field-sizing-content')}
            />
            {minLength > 1 && own.trim().length > 0 && own.trim().length < minLength && (
              <p className="t-meta text-text-muted">At least {minLength} characters.</p>
            )}
          </div>
        )}
      </div>
      {attachments && <div className="px-5 pt-3 pb-1">{attachments}</div>}
    </Modal>
  );
};
