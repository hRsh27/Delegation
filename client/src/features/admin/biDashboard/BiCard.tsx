import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { InlineError } from '../../../components';
import { cn } from '@/lib/utils';
import { CARD_CLASS } from '@/components/card';

interface BiCardProps {
  icon: LucideIcon;
  title: string;
  hint?: string;
  action?: ReactNode;
  /** New figures are on their way: the old ones stay, dimmed, so the layout never jumps. */
  updating?: boolean;
  className?: string;
  children: ReactNode;
}

export const BiCard = ({ icon: Icon, title, hint, action, updating, className, children }: BiCardProps) => (
  <section
    className={cn(CARD_CLASS, 'flex min-w-0 flex-col gap-4 p-4 transition-opacity duration-200 sm:p-5', updating && 'opacity-60', className)}
    aria-label={title}
    aria-busy={updating || undefined}
  >
    <header className="flex items-center gap-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-500/10 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
        <Icon className="size-4.5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="t-card font-display font-bold text-text">{title}</h2>
        {hint && <p className="t-meta hidden text-text-muted sm:block">{hint}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>
);

interface BiStateProps {
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  skeleton: ReactNode;
  children: ReactNode;
}

/** Loading, error with Retry, or the content. Empty is left to the content, which knows what to say. */
export const BiState = ({ loading, error, onRetry, skeleton, children }: BiStateProps) => {
  if (loading) return <>{skeleton}</>;
  if (error) return <InlineError message="These figures did not load." onRetry={onRetry} />;
  return <>{children}</>;
};
