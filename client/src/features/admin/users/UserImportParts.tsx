import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapse } from '../../../components';

/** What a step asks, in a few words. */
export const StepHead = ({ title, hint }: { title: string; hint?: ReactNode }) => (
  <div className="flex flex-col gap-0.5">
    <h3 className="t-section text-text">{title}</h3>
    {hint && <p className="t-meta text-text-muted">{hint}</p>}
  </div>
);

interface ImportFoldProps {
  title: string;
  count: number;
  hint?: string;
  startOpen?: boolean;
  children: ReactNode;
}

/** People or designations with nothing to do: only their number, until someone wants to see them. */
export const ImportFold = ({ title, count, hint, startOpen = false, children }: ImportFoldProps) => {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  return (
    <section aria-label={title} className="flex flex-col">
      <h4>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
        >
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-baseline gap-1.5 t-card font-display font-bold text-text">
              {title}
              <span className="t-meta font-medium tabular-nums text-text-muted">{count}</span>
            </span>
            {hint && <span className="t-meta text-text-muted">{hint}</span>}
          </span>
          <ChevronDown className={cn('size-4 shrink-0 text-text-muted transition-transform duration-200', open && 'rotate-180')} aria-hidden />
        </button>
      </h4>
      <Collapse id={id} open={open} lazy innerClassName="p-px">{children}</Collapse>
    </section>
  );
};

interface AskRowProps {
  /** Names the row in the page, so the button at the bottom can go to it. */
  ask?: string;
  title: ReactNode;
  detail?: ReactNode;
  /** A tick box before the name, whose whole line is then tapped. */
  tick?: ReactNode;
  children: ReactNode;
}

/** One name of the file on the left and what to choose for it on the right; on a phone one above the other. */
export const AskRow = ({ ask, title, detail, tick, children }: AskRowProps) => {
  const Name = tick ? 'label' : 'span';
  return (
    <div data-ask={ask} className="grid items-center gap-x-4 gap-y-1.5 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <Name className={cn('relative flex min-w-0 items-center gap-3', tick && 'min-h-11 cursor-pointer sm:pointer-fine:min-h-10')}>
        {tick}
        <span className="flex min-w-0 flex-col">
          <span className="min-w-0 break-words t-card font-display font-semibold text-text">{title}</span>
          {detail && <span className="t-meta tabular-nums text-text-muted">{detail}</span>}
        </span>
      </Name>
      <div className="flex min-w-0 flex-col gap-1.5">{children}</div>
    </div>
  );
};
