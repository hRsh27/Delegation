import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Collapse } from '../collapse';
import { ImportDropzone } from './ImportDropzone';
import { SheetColumns, type SheetColumn } from './SheetColumns';

/** "Name", "Name and Email", "Name, Email and Store". */
const listed = (names: readonly string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

interface ImportUploadProps {
  onFile: (file: File) => void;
  reading: boolean;
  accept?: readonly string[];
  limit?: string;
  columns: readonly SheetColumn[];
  /** Template and sample downloads, beside what the sheet needs. */
  actions: ReactNode;
  note?: ReactNode;
  /** More about what the sheet can hold, under its columns. */
  guide?: ReactNode;
  /** Another way to add rows, such as pasting them. */
  children?: ReactNode;
}

/** First step of an import: the upload box, and under it what the sheet needs. */
export const ImportUpload = ({ onFile, reading, accept, limit, columns, actions, note, guide, children }: ImportUploadProps) => {
  const id = useId();
  const [open, setOpen] = useState(false);
  const required = columns.filter((c) => c.required).map((c) => c.name);
  return (
    <div className="flex min-h-full flex-col gap-4">
      <ImportDropzone onFile={onFile} reading={reading} accept={accept} limit={limit} className="grow" />
      {children}
      <section aria-label="What goes in the sheet" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <p className="text-sm text-text-secondary">
            {required.length > 0 ? <>Your sheet needs <span className="font-semibold text-text">{listed(required)}</span>.</> : 'What goes in the sheet'}
          </p>
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        </div>
        {note && <p className="t-meta text-text-muted">{note}</p>}
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls={`${id}-all`}
          className="flex min-h-9 cursor-pointer items-center gap-1.5 self-start rounded-lg text-sm font-display font-semibold text-primary-700 outline-none transition-colors duration-150 hover:text-primary-800 focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:min-h-11 dark:text-primary-300"
        >
          {open ? 'Hide columns' : `See all ${columns.length} columns${guide ? ' and answer types' : ''}`}
          <ChevronDown className={cn('size-4 shrink-0 transition-transform duration-150 ease-out', open && 'rotate-180')} aria-hidden />
        </button>
        <Collapse id={`${id}-all`} open={open}>
          <div className="flex flex-col gap-3">
            <SheetColumns columns={columns} />
            {guide}
          </div>
        </Collapse>
      </section>
    </div>
  );
};
