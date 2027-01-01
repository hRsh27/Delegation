import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface PopupFooterProps {
  /** Gives the buttons the same width. Without it they fill the row on a phone, each as wide as its words need. */
  even?: boolean;
  /** A line above the buttons: what is still missing, or what will happen. */
  note?: ReactNode;
  children?: ReactNode;
}

/** The buttons under a popup, all the same height. */
export const PopupFooter = ({ even = false, note, children }: PopupFooterProps) => (
  <div className="flex shrink-0 flex-col gap-2 px-4 pt-2 pb-4">
    {note && <div className="px-1 text-sm text-text-muted">{note}</div>}
    {children && (
      <div className={cn('flex flex-wrap items-center justify-end gap-2 [&>button]:h-11 [&>button]:min-w-0', even ? '[&>button]:flex-1' : 'max-sm:[&>button]:flex-auto')}>
        {children}
      </div>
    )}
  </div>
);
