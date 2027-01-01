import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';
import { PopupFooter, PopupHeader, type PopupAction } from '../popup';
import { useDraggableDialog } from './useDraggableDialog';
import { useOptionalConfirm } from '../confirmDialog/confirmContext';
import { useCloseOnBack } from '../../lib/useCloseOnBack';

const SWIPE_CLOSE_PX = 96;
const SWIPE_FLICK_PX_PER_MS = 0.5;

const SIZE_CLASS = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-2xl',
  '2xl': 'sm:max-w-4xl',
  '3xl': 'sm:max-w-5xl',
  '4xl': 'sm:max-w-6xl',
} as const;

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  /** Takes the place of the visible title, such as a mode switch. The title stays for screen readers. */
  header?: ReactNode;
  /** A question: this sits large above a centred title and sentence, and there is no close button. */
  lead?: ReactNode;
  size?: keyof typeof SIZE_CLASS;
  /** What a form does, as one word at the top right, with Cancel across from it. */
  submit?: PopupAction;
  cancelLabel?: string;
  /** Buttons under the body, for a choice between actions or a second action of a form. */
  footer?: ReactNode;
  /** A line above those buttons: what is still missing, or what will happen. */
  footerNote?: ReactNode;
  contentClassName?: string;
  bodyClassName?: string;
  modal?: boolean;
  draggable?: boolean;
  dirty?: boolean;
  confirmClose?: () => boolean | Promise<boolean>;
  dismissOnOutsideClick?: boolean;
  closeOnBack?: boolean;
  children?: ReactNode;
}

export const Modal = ({
  open,
  onClose,
  title,
  description,
  header,
  lead,
  size = 'md',
  submit,
  cancelLabel,
  footer,
  footerNote,
  contentClassName,
  bodyClassName,
  modal = true,
  draggable = false,
  dirty = false,
  confirmClose,
  dismissOnOutsideClick = true,
  closeOnBack = true,
  children,
}: ModalProps) => {
  const { contentRef, isDragging, style: dragStyle, handleProps: dragHandleProps } = useDraggableDialog(open, draggable);
  const confirm = useOptionalConfirm();
  const guardPending = useRef(false);

  const guard: (() => boolean | Promise<boolean>) | undefined = confirmClose ?? (dirty
    ? () => confirm
      ? confirm({
          title: 'Discard changes?',
          description: 'What you entered here will be lost.',
          confirmLabel: 'Discard',
          cancelLabel: 'Keep editing',
          variant: 'danger',
        })
      : window.confirm('Discard changes? What you entered here will be lost.')
    : undefined);

  const requestClose = (): boolean | Promise<boolean> => {
    if (!guard) {
      onClose();
      return true;
    }
    if (guardPending.current) return false;
    const result = guard();
    if (result === true) {
      onClose();
      return true;
    }
    if (result === false) return false;
    guardPending.current = true;
    return result.then(
      (ok) => {
        guardPending.current = false;
        if (ok) onClose();
        return ok;
      },
      () => {
        guardPending.current = false;
        return false;
      },
    );
  };

  // On a computer too: the browser's Back closes the popup and stays on the page.
  useCloseOnBack(open && closeOnBack, requestClose, { enabled: true });

  const swipe = useRef<{ y: number; t: number; dy: number } | null>(null);
  const onSwipeDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    swipe.current = { y: e.clientY, t: performance.now(), dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (contentRef.current) contentRef.current.style.transition = 'none';
  };
  const onSwipeMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    const node = contentRef.current;
    if (!s || !node) return;
    s.dy = Math.max(0, e.clientY - s.y);
    node.style.transform = `translateY(${s.dy}px)`;
  };
  const onSwipeEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    const node = contentRef.current;
    if (!s || !node) return;
    const fast = s.dy > 40 && s.dy / Math.max(1, performance.now() - s.t) > SWIPE_FLICK_PX_PER_MS;
    const shouldClose = s.dy > SWIPE_CLOSE_PX || fast;
    if (shouldClose && !guard) {
      onClose();
      return;
    }
    node.style.transition = 'transform 200ms ease-out';
    node.style.transform = '';
    if (shouldClose) void requestClose();
  };

  const blockOutside = !modal || !!guard || !dismissOnOutsideClick;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) void requestClose();
      }}
      modal={modal}
    >
      <DialogContent
        ref={contentRef}
        showCloseButton={false}
        style={dragStyle}
        onInteractOutside={blockOutside ? (e) => e.preventDefault() : undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          const content = contentRef.current;
          const active = document.activeElement;
          if (content && active && active !== content && content.contains(active)) return;
          content?.focus({ preventScroll: true });
        }}
        // `overflow-clip`, not hidden: a hidden frame can still be scrolled by a field taking focus, which pushes everything out of it.
        className={cn('sm:w-[95vw]', SIZE_CLASS[size], 'flex max-h-[90dvh] flex-col gap-0 overflow-clip p-0 outline-none sm:p-0', isDragging && 'select-none', contentClassName)}
      >
        {/* A swipe down on the title closes the sheet on a phone. */}
        <div
          aria-hidden="true"
          onPointerDown={onSwipeDown}
          onPointerMove={onSwipeMove}
          onPointerUp={onSwipeEnd}
          onPointerCancel={onSwipeEnd}
          className={cn('absolute inset-x-24 top-0 z-10 touch-none sm:hidden', header ? 'h-4' : 'h-14')}
        />
        <div {...dragHandleProps} className={cn('shrink-0', draggable && 'sm:touch-none', draggable && (isDragging ? 'sm:cursor-grabbing' : 'sm:cursor-grab'))}>
          {lead ? (
            <div className="flex flex-col items-center gap-1.5 px-6 pt-7 pb-3 text-center">
              {lead}
              <DialogTitle className="mt-2 break-words">{title}</DialogTitle>
              <DialogDescription>{description}</DialogDescription>
            </div>
          ) : (
            <PopupHeader title={title} description={description} quietDescription={!!submit} header={header} submit={submit} start={submit && 'cancel'} cancelLabel={cancelLabel} />
          )}
        </div>

        <div className={cn('soft-fields custom-scrollbar relative flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto px-4 pt-1 empty:hidden', footer || footerNote ? 'pb-2' : 'pb-4', bodyClassName)}>
          {children}
        </div>

        {(footer || footerNote) && <PopupFooter even={size === 'sm' || size === 'md'} note={footerNote}>{footer}</PopupFooter>}
      </DialogContent>
    </Dialog>
  );
};
