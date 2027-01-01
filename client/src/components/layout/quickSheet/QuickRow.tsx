import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { CheckCheck } from 'lucide-react';
import { Skeleton } from '../../skeleton';
import { ROW_GROUP_CLASS } from '../../form';
import { InlineError } from '../../inlineError';
import { QUICK_MAX } from './quickShared';
import { CARD_CLASS } from '@/components/card';
import { cn } from '@/lib/utils';

interface QuickRowProps {
  title: string;
  to?: string;
  onOpen?: () => void;
  lead?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
}

export const QuickRow = ({ title, to, onOpen, lead, meta, action }: QuickRowProps) => {
  const body = (
    <>
      <span className="line-clamp-2 text-sm font-display font-semibold leading-snug text-text">{title}</span>
      {meta && <span className="flex flex-wrap items-center gap-1.5">{meta}</span>}
    </>
  );
  return (
    <li className="relative flex min-h-15 items-center gap-2 py-1.5 pr-4">
      {lead}
      {to ? (
        <Link
          to={to}
          viewTransition
          onClick={onOpen}
          className="flex min-h-11 min-w-0 flex-1 flex-col justify-center gap-0.5 rounded-lg py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 active:opacity-70"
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
}

export const QuickAction = ({ label, onClick, to, onOpen, busy = false }: QuickActionProps) => {
  const navigate = useNavigate();
  const press = () => {
    if (to) {
      onOpen?.();
      void navigate(to, { viewTransition: true });
    } else {
      onClick?.();
    }
  };
  return (
    <button type="button" onClick={press} disabled={busy} className="group -mr-1 flex min-h-11 shrink-0 cursor-pointer items-center px-1 outline-none disabled:cursor-not-allowed disabled:opacity-50 [-webkit-tap-highlight-color:transparent]">
      <span className="flex h-8 items-center rounded-full bg-primary-600 px-3.5 t-meta font-display font-semibold text-white transition-[background-color,scale] duration-150 ease-out group-active:scale-[0.985] group-focus-visible:ring-2 group-focus-visible:ring-primary-500/40">{label}</span>
    </button>
  );
};

interface QuickListProps {
  pending: boolean;
  error: boolean;
  onRetry: () => void;
  total: number;
  emptyTitle: string;
  emptyHint: string;
  children: ReactNode;
}

export const QuickList = ({ pending, error, onRetry, total, emptyTitle, emptyHint, children }: QuickListProps) => {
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
      <div className={cn(CARD_CLASS, 'flex items-center gap-3 px-4 py-3.5')}>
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
      <ul className={ROW_GROUP_CLASS}>{children}</ul>
      {total > QUICK_MAX && <p className="px-1 t-meta text-text-muted">And {total - QUICK_MAX} more. Open the full list to see them.</p>}
    </>
  );
};

