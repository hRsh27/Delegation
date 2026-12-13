import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { ImportCheck } from './ImportCheck';
import { ISSUE_TEXT, type IssueTone } from './importFieldState';

interface ImportPickBarProps {
  picked: number;
  total: number;
  /** Rows that can be picked; fewer than `total` when some are blocked. */
  pickable?: number;
  issue?: { tone: IssueTone; text: string } | null;
  onPickAll: (picked: boolean) => void;
}

/** "8 of 10 picked", what needs a look, and Pick all. */
export const ImportPickBar = ({ picked, total, pickable = total, issue, onPickAll }: ImportPickBarProps) => {
  const allPicked = pickable > 0 && picked === pickable;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="t-meta font-medium text-text-muted" aria-live="polite">
        <span className="font-semibold text-text">{picked} of {total}</span> picked
        {issue && <span className={ISSUE_TEXT[issue.tone]}> · {issue.text}</span>}
      </p>
      <button
        type="button"
        onClick={() => onPickAll(!allPicked)}
        disabled={pickable === 0}
        className="inline-flex min-h-9 cursor-pointer items-center rounded-lg px-2.5 t-meta font-display font-semibold text-primary-700 outline-none transition-colors duration-150 hover:bg-primary-500/10 focus-visible:ring-2 focus-visible:ring-primary-500/40 disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:min-h-11 dark:text-primary-300"
      >
        {allPicked ? 'Unpick all' : 'Pick all'}
      </button>
    </div>
  );
};

type PickLook = 'picked' | 'left' | 'blocked';

const ROW_LOOK: Record<PickLook, string> = {
  picked: 'cursor-pointer border-border/70 bg-surface hover:border-primary-500/40',
  left: 'cursor-pointer border-border/40 bg-surface-hover/30 opacity-60',
  blocked: 'cursor-not-allowed border-danger/30 bg-danger/5',
};

interface ImportPickRowProps {
  picked: boolean;
  blocked?: boolean;
  onPick: (picked: boolean) => void;
  children: ReactNode;
}

/** A row that is only picked or left out, not edited. */
export const ImportPickRow = ({ picked, blocked = false, onPick, children }: ImportPickRowProps) => {
  const pickLook: PickLook = picked ? 'picked' : 'left';
  return (
    <li>
      <label className={cn('flex items-start gap-3 rounded-lg border p-3 transition-[border-color,background-color,opacity] duration-200 ease-out', ROW_LOOK[blocked ? 'blocked' : pickLook])}>
        <ImportCheck checked={picked} disabled={blocked} onChange={onPick} />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">{children}</span>
      </label>
    </li>
  );
};
