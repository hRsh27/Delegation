import { AlertTriangle, Clock } from 'lucide-react';

/** Who has it now, in one line. The due date is in the details below, so it is only repeated here once it is late. */
export const DetailStatusLine = ({ who, late }: { who: string; late?: string | null }) => (
  <p className="flex flex-wrap items-center gap-x-3 gap-y-1 t-meta font-display font-medium text-text-secondary">
    <span className="inline-flex min-w-0 items-center gap-1.5">
      <Clock className="size-4 shrink-0 text-text-light" aria-hidden="true" />
      <span className="break-words">{who}</span>
    </span>
    {late && (
      <span className="inline-flex items-center gap-1.5 font-semibold text-danger">
        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
        {late}
      </span>
    )}
  </p>
);
