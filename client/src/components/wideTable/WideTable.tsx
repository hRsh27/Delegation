import type { ReactNode, RefObject } from 'react';
import { cn } from '@/lib/utils';
import { useWideTable } from './useWideTable';

interface WideTableProps {
  scrollerRef: RefObject<HTMLDivElement | null>;
  caption: string;
  /** The row of headings. Each `th` sticks to the top by itself only where it is pinned to a side. */
  head: ReactNode;
  /** The body. */
  children: ReactNode;
  /** Changes with the columns. */
  columnsKey: string;
  /** How the frame looks, such as `CARD_CLASS`. */
  className?: string;
  /** Scroll padding, so a row or day scrolled to is not left under a pinned column. */
  scrollerClassName?: string;
  tableClassName?: string;
  busy?: boolean;
}

/**
 * A table wider than the page, in the page's own scroll: it has no second vertical bar. Its headings stay at the top of
 * the screen while the rows pass under them, and its one sideways bar stays at the bottom of the screen.
 */
export const WideTable = ({ scrollerRef, caption, head, children, columnsKey, className, scrollerClassName, tableClassName, busy }: WideTableProps) => {
  const { frameRef, headRef, barRef } = useWideTable(scrollerRef, columnsKey);
  return (
    <div ref={frameRef} className={cn('group/wide relative min-w-0 overflow-clip', className)}>
      <span aria-hidden="true" className="absolute left-0 top-0 size-px" />
      {/* A copy of the headings, shown once the real ones have scrolled off: a box that scrolls sideways cannot pin them to the page. */}
      <div aria-hidden="true" className="invisible sticky top-0 z-40 h-0 group-data-stuck/wide:visible">
        <div ref={headRef} className="overflow-hidden shadow-card">
          <table className="table-fixed border-collapse text-left"><thead>{head}</thead></table>
        </div>
      </div>
      <div
        ref={scrollerRef}
        role="region"
        aria-label={`${caption}, scrolls sideways`}
        aria-busy={busy}
        tabIndex={0}
        className={cn('no-scrollbar relative overflow-x-auto overflow-y-hidden overscroll-x-contain outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40', scrollerClassName)}
      >
        <table className={cn('border-collapse text-left', tableClassName)}>
          <caption className="sr-only">{caption}</caption>
          <thead>{head}</thead>
          {children}
        </table>
      </div>
      <div ref={barRef} hidden aria-hidden="true" className="sticky bottom-0 z-40 overflow-x-auto overflow-y-hidden overscroll-x-contain bg-surface py-1 custom-scrollbar pointer-coarse:hidden">
        <div className="h-px" />
      </div>
    </div>
  );
};
