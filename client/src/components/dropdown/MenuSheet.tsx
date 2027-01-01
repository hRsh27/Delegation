import { useRef, type ReactNode } from 'react';
import { NavLink } from 'react-router';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '../ui/dialog';
import { SHEET_MOTION } from '../ui/floating';
import { SheetGrabHandle } from '../sheetGrabHandle';
import { useCloseOnBack } from '../../lib/useCloseOnBack';
import { haptic } from '../../lib/haptics';
import { cn } from '@/lib/utils';
import { MenuActionContent, SHEET_ROW } from './MenuActionContent';
import type { DropdownAction } from './types';

interface MenuSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Left out when something else opens it, such as a long press. */
  trigger?: ReactNode;
  items: DropdownAction[];
  title: string;
  subtitle?: string;
}

const BLOCK = 'shrink-0 overflow-clip rounded-2xl bg-surface';

/** Rows that belong together share a block. A heading, a separator or a red action starts the next one. */
const toBlocks = (items: DropdownAction[]) => items.reduce<DropdownAction[][]>((blocks, item, i) => {
  const turnsRed = item.variant === 'destructive' && items[i - 1]?.variant !== 'destructive';
  if (i === 0 || item.heading || item.separatorBefore || turnsRed) blocks.push([item]);
  else blocks[blocks.length - 1].push(item);
  return blocks;
}, []);

const Row = ({ item, onDone }: { item: DropdownAction; onDone: () => void }) => {
  const run = () => {
    haptic('tap');
    onDone();
    item.onClick?.();
  };
  const content = <MenuActionContent label={item.label} hint={item.hint} icon={item.icon} tone={item.tone} variant={item.variant} size="sheet" />;
  return item.to
    ? <NavLink to={item.to} onClick={run} className={SHEET_ROW}>{content}</NavLink>
    : <button type="button" onClick={run} disabled={item.disabled} className={SHEET_ROW}>{content}</button>;
};

/** A menu on a phone: one panel like every other popup, with its name on top, the rows in white blocks and Cancel always in reach. */
export const MenuSheet = ({ open, onOpenChange, trigger, items, title, subtitle }: MenuSheetProps) => {
  const sheetRef = useRef<HTMLDivElement>(null);
  const close = () => onOpenChange(false);
  useCloseOnBack(open, close);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent
        ref={sheetRef}
        showCloseButton={false}
        overlayClassName={SHEET_MOTION}
        onOpenAutoFocus={(e) => { e.preventDefault(); sheetRef.current?.focus({ preventScroll: true }); }}
        onCloseAutoFocus={(e) => { if (window.matchMedia('(pointer: coarse)').matches) e.preventDefault(); }}
        className={cn('flex max-h-[90dvh] flex-col gap-0 overflow-clip p-0 sm:max-w-sm sm:p-0', SHEET_MOTION)}
      >
        <SheetGrabHandle targetRef={sheetRef} onClose={close} />
        <div className="shrink-0 px-5 pt-4 pb-3 text-center">
          <DialogTitle className="line-clamp-2 break-words text-base">{title}</DialogTitle>
          <DialogDescription className={subtitle ? 'line-clamp-2' : 'sr-only'}>{subtitle ?? 'Choose what to do.'}</DialogDescription>
        </div>
        <div className="no-scrollbar flex min-h-0 flex-col gap-2 overflow-y-auto overscroll-contain px-3">
          {toBlocks(items).map((block) => (
            <div key={block[0].label} className={BLOCK}>
              {block[0].heading && <p className="px-4 pt-3 pb-1 text-sm font-medium text-text-muted">{block[0].heading}</p>}
              <ul className="flex flex-col divide-y divide-border/50">
                {block.map((item) => <li key={item.label}><Row item={item} onDone={close} /></li>)}
              </ul>
            </div>
          ))}
        </div>
        <div className="shrink-0 p-3 pt-2">
          <DialogClose className={cn(SHEET_ROW, 'justify-center rounded-2xl bg-surface font-semibold text-text')}>Cancel</DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  );
};
