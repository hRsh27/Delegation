import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Loader } from '../loaders/Loader';
import { DialogClose, DialogDescription, DialogTitle } from '../ui/dialog';
import { cn } from '@/lib/utils';

/** A word at the top of a popup that does something, such as Save or Reset. */
export interface PopupAction {
  /** One short word. It has to fit beside the title on a small phone. */
  label: string;
  /** What a screen reader says, when one word is not enough: "Create store" for "Create". */
  spokenLabel?: string;
  onClick?: () => void;
  /** The id of the form it sends. */
  form?: string;
  disabled?: boolean;
  isLoading?: boolean;
}

const TEXT_BUTTON =
  'flex min-h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-full px-3 text-base outline-none transition-[color,background-color,opacity] duration-150 ease-out hover:bg-surface active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-9 sm:text-sm sm:pointer-coarse:min-h-11 [-webkit-tap-highlight-color:transparent]';

const QUIET = 'text-text-muted hover:text-text';
const STRONG = 'font-semibold text-primary-700 dark:text-primary-300';

const ActionButton = ({ action: { label, spokenLabel, onClick, form, disabled, isLoading }, className }: { action: PopupAction; className: string }) => (
  <button
    type={form ? 'submit' : 'button'}
    form={form}
    onClick={onClick}
    disabled={disabled || isLoading}
    aria-busy={isLoading || undefined}
    aria-label={spokenLabel}
    className={cn(TEXT_BUTTON, className)}
  >
    {isLoading && <Loader size="sm" variant="slate" />}
    <span className="truncate">{label}</span>
  </button>
);

interface PopupHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  /** A form: its title and fields say enough, so the sentence is for screen readers only. */
  quietDescription?: boolean;
  /** Takes the place of the title, such as a switch between two ways to fill the form. */
  header?: ReactNode;
  /** On the right: what the popup is for. Without it there is a round close button. */
  submit?: PopupAction;
  /** On the left: the way out, or a second action. */
  start?: PopupAction | 'cancel';
  cancelLabel?: string;
  /** The round close button, when nothing else is on the right. */
  showClose?: boolean;
  className?: string;
}

/** The top of every popup, sheet and side panel: the way out on the left, the title in the middle, the one action on the right. */
export const PopupHeader = ({ title, description, quietDescription = false, header, submit, start, cancelLabel = 'Cancel', showClose = true, className }: PopupHeaderProps) => (
  <div className={cn('grid shrink-0 grid-cols-[minmax(max-content,1fr)_minmax(0,auto)_minmax(max-content,1fr)] items-center gap-1 px-2.5 pt-3 pb-2', className)}>
    <div className="flex min-w-11 justify-start">
      {start === 'cancel' ? (
        <DialogClose className={cn(TEXT_BUTTON, QUIET)}>{cancelLabel}</DialogClose>
      ) : start && <ActionButton action={start} className={QUIET} />}
    </div>
    <div className="flex min-w-0 flex-col py-1 text-center">
      <DialogTitle className={header ? 'sr-only' : 'line-clamp-2 break-words leading-snug'}>{title}</DialogTitle>
      <DialogDescription className={header || quietDescription || !description ? 'sr-only' : 't-meta leading-snug'}>{description}</DialogDescription>
      {header}
    </div>
    <div className="flex min-w-11 justify-end">
      {submit ? <ActionButton action={submit} className={STRONG} /> : showClose && start !== 'cancel' && (
        <DialogClose
          aria-label="Close"
          className="mr-1 flex size-9 cursor-pointer items-center justify-center rounded-full bg-surface text-text-muted outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11"
        >
          <X size={18} aria-hidden="true" />
        </DialogClose>
      )}
    </div>
  </div>
);
