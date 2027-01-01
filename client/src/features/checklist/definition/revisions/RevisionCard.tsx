import { useState } from 'react';
import { ArrowRight, Minus, Pause, Pencil, Play, Plus, RotateCcw, Trash2, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Avatar } from '../../../../components';
import { useSmoothHeight } from '../../../../lib/useSmoothHeight';
import type { ChecklistRevision, ChecklistRevisionChange } from '../../../../api/checklistDefinitions';
import { formatDateTime } from '../../checklistDisplay';
import { changeCaption, namesText, revisionNumber } from './revisionText';
import { CARD_CLASS } from '@/components/card';

const CHANGES_SHOWN = 4;

const KIND_LOOK: Record<ChecklistRevisionChange['kind'], { icon: LucideIcon; tone: string }> = {
  added: { icon: Plus, tone: 'bg-success/10 text-success' },
  removed: { icon: Minus, tone: 'bg-danger/10 text-danger' },
  changed: { icon: Pencil, tone: 'bg-primary-500/10 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200' },
};

const ACTION_LOOK: Record<Exclude<ChecklistRevision['action'], 'revised'>, { icon: LucideIcon; word: string }> = {
  created: { icon: Plus, word: 'Created' },
  paused: { icon: Pause, word: 'Paused' },
  resumed: { icon: Play, word: 'Resumed' },
  deleted: { icon: Trash2, word: 'Deleted' },
  restored: { icon: RotateCcw, word: 'Restored' },
};

const FromTo = ({ from, to }: { from?: string | null; to?: string | null }) => (
  <span className="inline-flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5">
    <span className="line-clamp-3 min-w-0 break-words text-text-muted">{from ?? 'None'}</span>
    <ArrowRight size={14} className="shrink-0 text-text-light" aria-label="to" />
    <span className="line-clamp-3 min-w-0 break-words font-semibold text-text">{to ?? 'None'}</span>
  </span>
);

const ChangeBody = ({ change }: { change: ChecklistRevisionChange }) => {
  if (change.names) return <p className="break-words text-sm text-text">{namesText(change.names)}</p>;
  if (change.parts) {
    // A reworded question already shows both its texts, so its name on top would repeat the old one.
    const reworded = change.parts.some((part) => part.label === 'Wording');
    return (
      <>
        {!reworded && <p className="line-clamp-2 break-words text-sm text-text">{change.label}</p>}
        <ul className="flex flex-col gap-1">
          {change.parts.map((part) => (
            <li key={part.label} className={cn('flex min-w-0 flex-wrap items-center gap-x-2', part.label === 'Wording' ? 'text-sm' : 't-meta')}>
              <span className={part.label === 'Wording' ? 'sr-only' : 'text-text-secondary'}>{part.label}</span>
              <FromTo from={part.from} to={part.to} />
            </li>
          ))}
        </ul>
      </>
    );
  }
  if (change.from !== undefined || change.to !== undefined) return <p className="text-sm"><FromTo from={change.from} to={change.to} /></p>;
  return change.kind === 'changed' ? null : <p className="line-clamp-3 break-words text-sm text-text">{change.label}</p>;
};

const ChangeRow = ({ change }: { change: ChecklistRevisionChange }) => {
  const { icon: Icon, tone } = KIND_LOOK[change.kind];
  return (
    <li className="flex min-w-0 items-start gap-3">
      <span className="flex w-8 shrink-0 justify-center" aria-hidden="true">
        <span className={cn('flex size-6 items-center justify-center rounded-full', tone)}><Icon size={12} /></span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5">
        <p className="t-meta text-text-muted">{changeCaption(change)}</p>
        <ChangeBody change={change} />
      </div>
    </li>
  );
};

export const RevisionCard = ({ entry }: { entry: ChecklistRevision }) => {
  const [expanded, setExpanded] = useState(false);
  const list = useSmoothHeight<HTMLUListElement>(String(expanded));
  const changes = entry.changes ?? [];
  // Never hide a single row behind a button that takes as much room as the row.
  const collapsible = changes.length > CHANGES_SHOWN + 1;
  const shown = collapsible && !expanded ? changes.slice(0, CHANGES_SHOWN) : changes;
  const look = entry.action === 'revised' ? null : ACTION_LOOK[entry.action];
  const number = revisionNumber(entry);

  return (
    <li className={cn(CARD_CLASS, 'flex flex-col gap-3 p-3 sm:p-4')}>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={entry.actor.name} src={entry.actor.avatarUrl} size="sm" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="break-words t-card font-display font-semibold leading-snug text-text">{entry.actor.name}</span>
          <span className="t-meta text-text-muted">
            {look && `${look.word} · `}
            <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
          </span>
        </div>
        <span className="flex h-7 min-w-7 shrink-0 items-center justify-center rounded-full border border-border px-1.5 t-meta font-display font-semibold tabular-nums text-text-secondary">
          {look ? <look.icon size={14} aria-hidden="true" /> : number !== null && <><span className="sr-only">Revision </span>{number}</>}
        </span>
      </div>

      {entry.action === 'revised' && changes.length === 0 && (
        <p className="pl-11 t-meta text-text-muted">{entry.changes ? 'Saved with no changes' : 'Details are no longer kept'}</p>
      )}

      {shown.length > 0 && (
        <ul ref={list} className="flex flex-col gap-3 border-t border-border/60 pt-3">
          {shown.map((change, index) => <ChangeRow key={`${change.kind}-${change.label}-${index}`} change={change} />)}
        </ul>
      )}

      {collapsible && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((open) => !open)}
          className="min-h-9 cursor-pointer self-center rounded-full border border-border px-4 t-meta font-display font-semibold text-text-secondary outline-none transition-colors duration-150 hover:border-border-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:min-h-11"
        >
          {expanded ? 'Show less' : `Show ${changes.length - CHANGES_SHOWN} more`}
        </button>
      )}
    </li>
  );
};
