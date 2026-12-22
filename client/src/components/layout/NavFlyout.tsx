import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/utils';
import { Popover, PopoverAnchor, PopoverContent } from '../ui/popover';

export interface NavFlyoutItem {
  /** The page to open, or only a unique key when `onSelect` is set. */
  to: string;
  label: string;
  active: boolean;
  onSelect?: () => void;
}

interface NavFlyoutProps {
  label: string;
  /** Makes the heading a link, when the group has a page of its own. */
  headingTo?: string;
  items: NavFlyoutItem[];
  /** The icon-only sidebar link the sub-pages hang from. */
  children: ReactNode;
}

const CLOSE_DELAY_MS = 150;
const ITEM_CLASS =
  'relative flex w-full min-w-0 items-center min-h-9 pointer-coarse:min-h-11 rounded-lg px-3 py-2 text-left text-sm font-medium cursor-pointer transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40';

/** Sub-pages of a collapsed sidebar item: opens on hover, keyboard focus, or a tap on touch screens. */
export const NavFlyout = ({ label, headingTo, items, children }: NavFlyoutProps) => {
  const [open, setOpen] = useState(false);
  const anchorRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const returningFocus = useRef(false);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const show = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const close = () => {
    window.clearTimeout(closeTimer.current);
    setOpen(false);
  };
  const closeSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };

  // Mouse only: a tap also fires enter and leave, which would close the menu it just opened.
  const onPointerEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') show(); };
  const onPointerLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') closeSoon(); };

  const targets = () => Array.from(contentRef.current?.querySelectorAll<HTMLElement>('a, button') ?? []);
  const focusAnchor = () => {
    returningFocus.current = true;
    anchorRef.current?.querySelector<HTMLElement>('a')?.focus();
    returningFocus.current = false;
    close();
  };

  const onContentKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const list = targets();
    const next = list.indexOf(document.activeElement as HTMLElement) + (e.key === 'ArrowDown' ? 1 : -1);
    if (next < 0) focusAnchor();
    else list[next]?.focus();
  };

  const onAnchorClick = (e: MouseEvent) => {
    if (!window.matchMedia('(pointer: coarse)').matches) {
      close();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    show();
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <div
          ref={anchorRef}
          className="flex flex-1 min-w-0"
          onPointerEnter={onPointerEnter}
          onPointerLeave={onPointerLeave}
          onFocus={() => { if (!returningFocus.current) show(); }}
          onBlur={(e) => { if (!contentRef.current?.contains(e.relatedTarget)) closeSoon(); }}
          onClickCapture={onAnchorClick}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowDown' || !open) return;
            e.preventDefault();
            targets()[0]?.focus();
          }}
        >
          {children}
        </div>
      </PopoverAnchor>
      <PopoverContent
        ref={contentRef}
        side="right"
        align="start"
        sideOffset={10}
        collisionPadding={8}
        aria-label={label}
        className="w-52 p-1.5"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => {
          if (!contentRef.current?.contains(document.activeElement)) return;
          e.preventDefault();
          focusAnchor();
        }}
        onInteractOutside={(e) => { if (anchorRef.current?.contains(e.target as Node)) e.preventDefault(); }}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        onKeyDown={onContentKeyDown}
      >
        {headingTo ? (
          <Link viewTransition to={headingTo} onClick={close} className={cn(ITEM_CLASS, 'font-display font-bold text-text hover:bg-surface-hover')}>
            {label}
          </Link>
        ) : (
          <p className="px-3 py-1.5 t-meta font-display font-bold text-text-muted">{label}</p>
        )}
        {items.map(({ to, label: itemLabel, active, onSelect }) => onSelect ? (
          <button
            key={to}
            type="button"
            onClick={() => { close(); onSelect(); }}
            className={cn(ITEM_CLASS, 'text-text-secondary hover:bg-surface-hover hover:text-text')}
          >
            {itemLabel}
          </button>
        ) : (
          <Link
            key={to}
            viewTransition
            to={to}
            onClick={close}
            aria-current={active ? 'page' : undefined}
            className={cn(
              ITEM_CLASS,
              active
                ? 'bg-primary-500/10 font-semibold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300'
                : 'text-text-secondary hover:bg-surface-hover hover:text-text',
            )}
          >
            <span className="truncate">{itemLabel}</span>
          </Link>
        ))}
      </PopoverContent>
    </Popover>
  );
};
