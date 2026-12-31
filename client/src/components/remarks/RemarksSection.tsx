import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDayTime } from '../../lib/dateFormat';
import { Avatar } from '../avatar';
import { RollingCount } from '../rollingCount';

const VISIBLE = 3;

export interface RemarkEntry {
  id: string;
  name: string;
  at: string;
  text: string;
  /** Photos and files sent with it. */
  media?: ReactNode;
}

interface RemarksSectionProps {
  /** Newest first. */
  remarks: readonly RemarkEntry[];
  /** Left out for someone who can only read. */
  composer?: ReactNode;
  /** Sits beside the title. */
  notice?: ReactNode;
}

/** What people wrote about a ticket or a delegation, and the box to write the next one. */
export const RemarksSection = ({ remarks, composer, notice }: RemarksSectionProps) => {
  const [showAll, setShowAll] = useState(false);
  const hidden = remarks.length - VISIBLE;
  if (!composer && !remarks.length && !notice) return null;

  return (
    <section aria-label="Remarks" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="t-card font-display font-bold text-text">
          Remarks{remarks.length > 0 && <span className="font-semibold tabular-nums text-text-muted"> <RollingCount value={remarks.length} /></span>}
        </h3>
        {notice}
      </div>
      {composer}
      {remarks.length > 0 && (
        <ol className="flex flex-col gap-3">
          {(showAll ? remarks : remarks.slice(0, VISIBLE)).map(({ id, name, at, text, media }) => (
            <li key={id} className="flex gap-3">
              <Avatar name={name} size="sm" />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="flex flex-wrap items-baseline justify-between gap-x-3 t-meta">
                  <span className="font-display font-semibold text-text">{name}</span>
                  <time dateTime={at} className="tabular-nums text-text-muted">{formatDayTime(new Date(at))}</time>
                </p>
                {text && <p className="text-sm leading-relaxed whitespace-pre-wrap break-words text-text-secondary select-text">{text}</p>}
                {media && <div className="pt-1 empty:hidden">{media}</div>}
              </div>
            </li>
          ))}
        </ol>
      )}
      {hidden > 0 && (
        <button
          type="button"
          onClick={() => setShowAll((v) => !v)}
          aria-expanded={showAll}
          className="-ml-2 inline-flex h-9 cursor-pointer items-center gap-1 self-start rounded-lg px-2 t-meta font-display font-semibold text-primary-700 outline-none transition-colors duration-150 hover:bg-primary-500/10 focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300 pointer-coarse:h-11"
        >
          {showAll ? 'Show less' : `Show ${hidden} earlier ${hidden === 1 ? 'remark' : 'remarks'}`}
          <ChevronDown className={cn('size-4 transition-transform duration-150', showAll && 'rotate-180')} aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
