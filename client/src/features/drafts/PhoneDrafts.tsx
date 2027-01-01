import { FileClock, Trash2 } from 'lucide-react';
import { InlineError } from '../../components';
import type { Draft } from '../../api/drafts';
import { formatClock12, formatDayTime } from '../../lib/dateFormat';
import { PhoneEmpty } from '../tasks/phone/PhoneEmpty';
import { PhoneListSkeleton } from '../tasks/phone/PhoneListRow';
import { PhonePage } from '../tasks/phone/PhonePage';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface PhoneDraftsProps {
  noun: string;
  drafts?: readonly Draft[];
  isError: boolean;
  onRetry: () => void;
  onOpen: (draft: Draft) => void;
  onDelete: (draft: Draft) => void;
  onLeave: () => void;
}

const savedText = (iso: string) => {
  const at = new Date(iso);
  return at.toDateString() === new Date().toDateString() ? `Saved today, ${formatClock12(at)}` : `Saved ${formatDayTime(at)}`;
};

export const PhoneDrafts = ({ noun, drafts, isError, onRetry, onOpen, onDelete, onLeave }: PhoneDraftsProps) => (
  <PhonePage title="Drafts" description={`Saved ${noun}s that are not sent yet`} leave="back" onLeave={onLeave}>
    {isError ? <InlineError message="Couldn't load your drafts." onRetry={onRetry} />
      : !drafts ? <PhoneListSkeleton label="Loading drafts" rows={3} />
        : drafts.length === 0 ? <PhoneEmpty icon={FileClock} title="No drafts" text={`Tap Save draft on a new ${noun} to finish it later.`} />
          : (
            <>
              <ul className={cn(CARD_CLASS, 'flex flex-col divide-y divide-border/50 overflow-clip pl-4')}>
                {drafts.map((draft) => (
                  <li key={draft.id} className="flex items-center gap-1 pr-1.5">
                    <button
                      type="button"
                      onClick={() => onOpen(draft)}
                      className="flex min-h-14 min-w-0 flex-1 cursor-pointer flex-col justify-center gap-0.5 rounded-md py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
                    >
                      <span className="text-sm font-semibold break-words text-text">{draft.title}</span>
                      <span className="t-meta tabular-nums text-text-muted">{savedText(draft.updatedAt)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(draft)}
                      aria-label={`Delete ${draft.title}`}
                      className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-text-muted outline-none transition-colors duration-150 ease-out active:text-danger focus-visible:ring-2 focus-visible:ring-danger/30"
                    >
                      <Trash2 className="size-4.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="px-1 text-sm text-text-muted">Only you can see your drafts. Photos are not kept in a draft.</p>
            </>
          )}
  </PhonePage>
);
