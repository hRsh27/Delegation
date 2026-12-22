import type { ReactNode } from 'react';
import { AlertCircle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ISSUE_TEXT, type IssueTone } from './importFieldState';

/** One line under a row: amber for "have a look", red for "must fix". */
export const ImportIssue = ({ tone, children }: { tone: IssueTone; children: ReactNode }) => (
  <span className={cn('flex items-start gap-1.5 t-meta font-medium', ISSUE_TEXT[tone])}>
    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
    <span className="min-w-0">{children}</span>
  </span>
);

/** What happened to the file as a whole, such as skipped rows. */
export const ImportNote = ({ children }: { children: ReactNode }) => (
  <p className="flex items-start gap-1.5 rounded-lg bg-surface-hover/60 px-3 py-2 t-meta text-text-secondary">
    <Info className="mt-0.5 size-3.5 shrink-0 text-text-muted" aria-hidden="true" />
    <span className="min-w-0">{children}</span>
  </p>
);
