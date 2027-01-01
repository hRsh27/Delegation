import { useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { useIsPhone } from '../../lib/useMediaQuery';
import { cn } from '@/lib/utils';
import { SheetGrabHandle } from '../sheetGrabHandle';

interface SidePanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** In front of the title, such as a face. */
  lead?: ReactNode;
  /** Under the title, such as tabs or a search box. It stays put while the rest scrolls. */
  toolbar?: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  children: ReactNode;
}

/** More about one thing, or a long list, without leaving the page: from the right on a wide screen, from the bottom on a phone. */
export const SidePanel = ({ open, onClose, title, description, lead, toolbar, footer, bodyClassName, children }: SidePanelProps) => {
  const isPhone = useIsPhone();
  const panelRef = useRef<HTMLDivElement>(null);
  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <SheetContent
        ref={panelRef}
        side={isPhone ? 'bottom' : 'right'}
        showCloseButton={false}
        onOpenAutoFocus={(e) => { e.preventDefault(); panelRef.current?.focus({ preventScroll: true }); }}
        className={cn('flex flex-col gap-0 overflow-clip p-0 pb-0 shadow-none', isPhone ? 'max-h-[90dvh] rounded-t-2xl' : 'h-full w-full sm:max-w-[30rem]')}
      >
        {isPhone && <SheetGrabHandle targetRef={panelRef} onClose={onClose} />}
        <header className="flex shrink-0 flex-col gap-3 px-5 pt-1 pb-2 sm:pt-4">
          <div className="flex items-start justify-between gap-3">
            {lead}
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <SheetTitle className="line-clamp-2 break-words pr-0 t-section font-display font-semibold tracking-normal">{title}</SheetTitle>
              <SheetDescription className={cn('font-normal', !description && 'sr-only')}>{description ?? title}</SheetDescription>
            </div>
            <SheetClose
              aria-label="Close"
              className="-m-1 flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:size-11 max-sm:sr-only max-sm:focus-visible:not-sr-only"
            >
              <X size={18} aria-hidden="true" />
            </SheetClose>
          </div>
          {toolbar}
        </header>
        <div className={cn('custom-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pt-2', footer ? 'pb-4' : 'pb-[max(1rem,var(--safe-bottom))]', bodyClassName)}>{children}</div>
        {footer && <div className="flex shrink-0 gap-2 px-5 pt-2 pb-[max(1rem,var(--safe-bottom))] max-sm:[&>button]:h-11 max-sm:[&>button]:flex-1 sm:justify-end sm:pb-5">{footer}</div>}
      </SheetContent>
    </Sheet>
  );
};
