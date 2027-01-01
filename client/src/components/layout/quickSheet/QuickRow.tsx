import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Skeleton } from '../../skeleton';
import { Button } from '../../button';
import { InlineError } from '../../inlineError';
import { QUICK_MAX } from './quickShared';

interface QuickRowProps {
  title: string;
  to?: string;
  onOpen?: () => void;
  hot?: boolean;
  lead?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  /** Split by lines instead of boxes. */
  flat?: boolean;
}

export const QuickRow = ({ title, to, onOpen, hot = false, lead, meta, action, flat = false }: QuickRowProps) => {
  const body = (
    <>
      <span className="line-clamp-2 text-sm font-display font-semibold leading-snug text-text">{title}</span>
      {meta && <span className="flex flex-wrap items-center gap-1.5">{meta}</span>}
    </>
  );
  return (
    <li
      className={cn(
        'relative flex items-center gap-2',
        flat
          ? 'min-h-15 border-b border-border/50 py-1.5 pr-5 last:border-b-0'
          : ['min-h-16 rounded-xl border bg-surface py-2 pl-3 pr-2 transition-colors duration-150', hot ? 'border-danger/30' : 'border-border/70'],
      )}
    >
      {hot && !flat && <span className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-danger" aria-hidden="true" />}
      {lead}
      {to ? (
        <Link
          to={to}
          viewTransition
          onClick={onOpen}
          className={cn('flex min-w-0 flex-1 flex-col rounded-lg py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 active:opacity-70', flat ? 'min-h-11 justify-center gap-0.5' : 'gap-1.5')}
        >
          {body}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-0.5">{body}</div>
      )}
      {action}
    </li>
  );
};

interface QuickActionProps {
  label: string;
  onClick?: () => void;
  to?: string;
  onOpen?: () => void;
  busy?: boolean;
  /** Drawn as the pill the phone lists use. */
  pill?: boolean;
}

export const QuickAction = ({ label, onClick, to, onOpen, busy = false, pill = false }: QuickActionProps) => {
  const navigate = useNavigate();
  const press = () => {
    if (to) {
      onOpen?.();
      void navigate(to, { viewTransition: true });
    } else {
      onClick?.();
    }
  };
  if (pill) {
    return (
      <button type="button" onClick={press} disabled={busy} className="group -mr-1 flex min-h-11 shrink-0 cursor-pointer items-center px-1 outline-none disabled:cursor-not-allowed disabled:opacity-50 [-webkit-tap-highlight-color:transparent]">
        <span className="flex h-8 items-center rounded-full bg-primary-600 px-3.5 t-meta font-display font-semibold text-white transition-[background-color,scale] duration-150 ease-out group-active:scale-[0.985] group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40">{label}</span>
      </button>
    );
  }
  return (
    <Button
      type="button"
      size="sm"
      isLoading={busy}
      className="shrink-0"
      onClick={press}
    >
      {label}
    </Button>
  );
};

interface QuickListProps {
  pending: boolean;
  error: boolean;
  onRetry: () => void;
  total: number;
  emptyTitle: string;
  emptyHint: string;
  /** Rows split by lines instead of boxes. */
  flat?: boolean;
  children: ReactNode;
}

export const QuickList = ({ pending, error, onRetry, total, emptyTitle, emptyHint, flat = false, children }: QuickListProps) => {
  if (pending) {
    return (
      <div className="flex flex-col gap-2" role="status" aria-label="Loading">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }
  if (error) return <InlineError message="This list didn't load." onRetry={onRetry} />;
  if (total === 0) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 px-3 py-3.5">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-success/15 text-success" aria-hidden="true">
          <CheckCheck className="size-5" strokeWidth={2.5} />
        </span>
        <div className="flex min-w-0 flex-col">
          <p className="t-card font-display font-bold text-text">{emptyTitle}</p>
          <p className="t-meta text-text-muted">{emptyHint}</p>
        </div>
      </div>
    );
  }
  return (
    <>
      <ul className={cn('flex flex-col', !flat && 'gap-2')}>{children}</ul>
      {total > QUICK_MAX && <p className="px-1 t-meta text-text-muted">And {total - QUICK_MAX} more. Open the full list to see them.</p>}
    </>
  );
};

