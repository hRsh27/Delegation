import type { ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { RoundIcon } from '../../workPage/RecordDetail';
import { WORK_KIND, type WorkKind } from '../../workPage/workKinds';

interface WorkSheetRowProps {
  kind: WorkKind;
  title: string;
  /** Opens the work. Left out when this person may only look. */
  onOpen?: () => void;
  children: ReactNode;
}

/** One piece of work in a popup: what kind it is, its name and one line about it. */
export const WorkSheetRow = ({ kind, title, onOpen, children }: WorkSheetRowProps) => {
  const { icon, tone, label } = WORK_KIND[kind];
  return (
    <li>
      <button
        type="button"
        disabled={!onOpen}
        onClick={onOpen}
        className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 pr-5 text-left outline-none transition-colors duration-150 ease-out active:bg-surface-hover pointer-fine:enabled:hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 disabled:cursor-default"
      >
        <RoundIcon icon={icon} tone={tone} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="line-clamp-2 break-words text-base text-text sm:text-sm"><span className="sr-only">{label}: </span>{title}</span>
          <span className="line-clamp-2 t-meta text-text-muted">{children}</span>
        </span>
        {onOpen && <ChevronRight size={16} className="shrink-0 text-text-light" aria-hidden="true" />}
      </button>
    </li>
  );
};
