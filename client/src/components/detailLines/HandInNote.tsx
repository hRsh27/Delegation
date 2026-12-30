import type { ReactNode } from 'react';
import { formatDayTime } from '../../lib/dateFormat';

interface HandInNoteProps {
  by?: string | null;
  at: string;
  note?: string | null;
  /** What the approver asked for the last time it was sent back. */
  askedEarlier?: string | null;
  children?: ReactNode;
}

/** What the team wrote when they finished: the first thing an approver needs to read. */
export const HandInNote = ({ by, at, note, askedEarlier, children }: HandInNoteProps) => (
  <section aria-label="What was done" className="flex flex-col gap-1.5 rounded-xl border border-border/60 bg-surface-hover/40 px-3 py-2.5">
    <p className="flex flex-wrap items-baseline justify-between gap-x-3 t-meta">
      <span className="font-display font-semibold text-text">What was done</span>
      <span className="tabular-nums text-text-muted">{[by, formatDayTime(new Date(at))].filter(Boolean).join(', ')}</span>
    </p>
    <p className="t-card leading-relaxed whitespace-pre-wrap break-words text-text">{note || 'No note was added.'}</p>
    {children}
    {askedEarlier && <p className="t-meta break-words text-text-muted">Sent back before: {askedEarlier}</p>}
  </section>
);
