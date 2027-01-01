import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { DETAIL_FOOTER_CLASS, DETAIL_SHEET_CLASS } from '../../../components/detailLayout';
import { PhoneFormHeader } from './form/PhoneFormHeader';
import { PHONE_PAGE_TINT } from './phoneTaskDisplay';

interface PhonePageProps {
  title: string;
  description: string;
  leave: 'back' | 'close';
  onLeave: () => void;
  /** Someone is typing: the bar offers Done, which closes the keyboard. */
  typing?: boolean;
  onTyping?: (typing: boolean) => void;
  /** Sits at the end of the top bar. */
  action?: ReactNode;
  /** A line of tabs that stays under the top bar. */
  tabs?: ReactNode;
  footer?: ReactNode;
  /** The sections run to the edges, for reading instead of filling in. */
  flush?: boolean;
  children: ReactNode;
}

/** A full page over the list: a top bar, white groups on the tinted page, and one line of buttons. */
export const PhonePage = ({ title, description, leave, onLeave, typing, onTyping, action, tabs, footer, flush = false, children }: PhonePageProps) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  return (
    <Sheet open onOpenChange={(open) => { if (!open) onLeave(); }}>
      <SheetContent
        ref={sheetRef}
        showCloseButton={false}
        data-full-page
        onOpenAutoFocus={(e) => { e.preventDefault(); sheetRef.current?.focus({ preventScroll: true }); }}
        className={cn(DETAIL_SHEET_CLASS, 'max-sm:border-l-0')}
      >
        <PhoneFormHeader title={title} description={description} leave={leave} onLeave={onLeave} typing={typing}>{action}</PhoneFormHeader>
        {tabs && <div className="flex min-h-12 shrink-0 border-b border-border/60 bg-surface">{tabs}</div>}
        <div
          onFocus={(e) => onTyping?.(e.target instanceof HTMLTextAreaElement)}
          onBlur={() => onTyping?.(false)}
          className={cn('flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain *:shrink-0', flush ? 'pb-3' : 'p-3', PHONE_PAGE_TINT)}
        >
          {children}
        </div>
        {footer && <div className={cn(DETAIL_FOOTER_CLASS, 'flex gap-2')}>{footer}</div>}
      </SheetContent>
    </Sheet>
  );
};
