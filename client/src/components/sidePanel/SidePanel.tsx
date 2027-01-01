import { useRef, type ReactNode } from 'react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useIsPhone } from '../../lib/useMediaQuery';
import { cn } from '@/lib/utils';
import { PopupFooter, PopupHeader } from '../popup';
import { SheetGrabHandle } from '../sheetGrabHandle';

interface SidePanelProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  /** Under the title, such as a face and a score. */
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
        className={cn('gap-0 overflow-clip bg-background p-0', isPhone ? 'max-h-[90dvh]' : 'w-full sm:max-w-[30rem]')}
      >
        {isPhone && <SheetGrabHandle targetRef={panelRef} onClose={onClose} />}
        <PopupHeader title={title} description={description} />
        {(lead || toolbar) && <div className="flex shrink-0 flex-col gap-3 px-4 pb-2">{lead}{toolbar}</div>}
        <div className={cn('soft-fields custom-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1', footer ? 'pb-2' : 'pb-4', bodyClassName)}>{children}</div>
        {footer && <PopupFooter>{footer}</PopupFooter>}
      </SheetContent>
    </Sheet>
  );
};
