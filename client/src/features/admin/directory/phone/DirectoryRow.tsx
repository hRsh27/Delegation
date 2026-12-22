import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '../../../../components';

interface DirectoryRowProps {
  title: string;
  line: string;
  alert?: boolean;
  muted?: boolean;
  busy?: boolean;
  lead?: ReactNode;
  aside?: ReactNode;
  onOpen: () => void;
}

export const DirectoryRow = ({ title, line, alert = false, muted = false, busy = false, lead, aside, onOpen }: DirectoryRowProps) => (
  <li className={cn('border-b border-border/60', busy && 'pointer-events-none opacity-60')}>
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="flex min-h-16 w-full cursor-pointer items-center gap-3 py-2 text-left outline-none transition-colors duration-150 hover:bg-surface-hover/60 active:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40"
    >
      {lead}
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className={cn('line-clamp-2 break-words t-card font-display font-bold leading-snug', muted ? 'text-text-muted' : 'text-text')}>{title}</span>
        <span className={cn('line-clamp-2 t-meta leading-snug', alert ? 'text-warning' : 'text-text-muted')}>{line}</span>
      </span>
      {aside && <span className="shrink-0 t-meta tabular-nums text-text-secondary">{aside}</span>}
      <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />
    </button>
  </li>
);

export const DirectoryRowsSkeleton = ({ label, round = false }: { label: string; round?: boolean }) => (
  <div role="status" aria-label={label} className="flex flex-col">
    {Array.from({ length: 7 }).map((_, i) => (
      <div key={i} className="flex min-h-16 items-center gap-3 border-b border-border/60 py-2">
        {round && <Skeleton className="size-10 shrink-0 rounded-full" />}
        <span className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-48" />
        </span>
      </div>
    ))}
  </div>
);
