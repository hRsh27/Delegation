import type { ReactNode } from 'react';

/** A phone page's one big button, kept above the app's own bottom bar. `note` says what it leaves out. */
export const BottomAction = ({ note, children }: { note?: string; children: ReactNode }) => (
  <>
    {/* Keeps the last row clear of the bar. */}
    <div aria-hidden="true" className={note ? 'h-25 shrink-0' : 'h-18 shrink-0'} />
    <div className="app-bottom-chrome fixed inset-x-0 bottom-[calc(4.5rem+var(--nav-gap))] z-30 flex flex-col gap-2 border-t border-border/60 bg-surface p-3">
      {note && <p className="px-1 t-meta text-text-muted">{note}</p>}
      {children}
    </div>
  </>
);
