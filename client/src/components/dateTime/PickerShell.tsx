import { useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '../ui/dialog';
import { useMediaQuery } from '../../lib/useMediaQuery';
import { useCloseOnBack } from '../../lib/useCloseOnBack';
import { cn } from '@/lib/utils';
import { PICKER_SHEET_QUERY } from './calendarCore';

const SWIPE_CLOSE_PX = 80;

const focusSearchInput = (container: HTMLElement | null) => {
  if (!container) return;
  if (window.matchMedia('(pointer: coarse)').matches) return;
  container.querySelector<HTMLInputElement>('input[type="search"], input[type="text"]')?.focus();
};

interface PickerShellProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: ReactNode;
  triggerAside?: ReactNode;
  wrapperClassName?: string;
  bare?: boolean;
  title: string;
  sheetFooter?: ReactNode;
  popoverClassName?: string;
  collisionBoundary?: HTMLElement | null;
  children: ReactNode;
}

export const PickerShell = ({
  open, onOpenChange, trigger, triggerAside, wrapperClassName, bare = false, title, sheetFooter, popoverClassName, collisionBoundary, children,
}: PickerShellProps) => {
  const sheet = useMediaQuery(PICKER_SHEET_QUERY);
  useCloseOnBack(open && sheet, () => onOpenChange(false));
  const bodyRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const sheetRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number } | null>(null);
  const onDragStart = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button')) return;
    drag.current = { y: e.clientY, dy: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    if (sheetRef.current) sheetRef.current.style.transition = 'none';
  };
  const onDragMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || !sheetRef.current) return;
    drag.current.dy = Math.max(0, e.clientY - drag.current.y);
    sheetRef.current.style.transform = `translateY(${drag.current.dy}px)`;
  };
  const onDragEnd = () => {
    const moved = drag.current?.dy ?? 0;
    drag.current = null;
    if (moved > SWIPE_CLOSE_PX) {
      onOpenChange(false);
      return;
    }
    if (!sheetRef.current) return;
    sheetRef.current.style.transition = 'transform 200ms ease-out';
    sheetRef.current.style.transform = '';
  };

  if (sheet) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        {bare ? (
          <DialogTrigger asChild>{trigger}</DialogTrigger>
        ) : (
          <div className={cn('relative', wrapperClassName)}>
            <DialogTrigger asChild>{trigger}</DialogTrigger>
            {triggerAside}
          </div>
        )}
        <DialogContent
          ref={sheetRef}
          showCloseButton={false}
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            focusSearchInput(bodyRef.current);
          }}
          className="p-0 sm:p-0 pb-0 sm:pb-0 gap-0 flex flex-col rounded-t-2xl max-h-[92dvh] overflow-hidden sm:w-fit sm:min-w-96 sm:max-w-[calc(100vw-1.5rem)]"
        >
          <div
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
            className="relative shrink-0 flex items-center justify-between gap-3 pl-5 pr-2 pt-3 pb-1 max-sm:touch-none"
          >
            <span className="absolute left-1/2 top-2 h-1 w-8 -translate-x-1/2 rounded-full bg-border-hover sm:hidden" aria-hidden="true" />
            <DialogTitle className="t-section font-display font-semibold text-text">{title}</DialogTitle>
            <DialogClose
              aria-label="Close"
              className="flex items-center justify-center size-11 rounded-full text-text-muted hover:text-text hover:bg-surface-hover cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
            >
              <X size={18} />
            </DialogClose>
          </div>
          <DialogDescription className="sr-only">Make your choice below.</DialogDescription>
          <div ref={bodyRef} className={cn('flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 flex flex-col gap-3', sheetFooter ? 'pb-4' : 'pb-[max(1rem,env(safe-area-inset-bottom))]')}>{children}</div>
          {sheetFooter && (
            <div className="shrink-0 border-t border-border/60 px-4 sm:hidden pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{sheetFooter}</div>
          )}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Popover open={open} modal onOpenChange={onOpenChange}>
      {bare ? (
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      ) : (
        <div className={cn('relative', wrapperClassName)}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          {triggerAside}
        </div>
      )}
      <PopoverContent
        ref={popoverRef}
        align="start"
        sideOffset={6}
        collisionPadding={12}
        collisionBoundary={collisionBoundary ?? undefined}
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          focusSearchInput(popoverRef.current);
        }}
        className={cn(
          'w-auto max-w-[calc(100vw-1.5rem)] max-h-[min(36rem,var(--radix-popover-content-available-height))] overflow-y-auto overscroll-contain custom-scrollbar p-3',
          popoverClassName,
        )}
      >
        {children}
      </PopoverContent>
    </Popover>
  );
};

export type { PickerShellProps };
