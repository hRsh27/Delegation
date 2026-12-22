import { useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Button, InlineError } from '../../../../components';
import { cn } from '@/lib/utils';
import { pastedRowsToCsv } from './pastedTable';

const ACCEPTED = ['.csv', '.xlsx', '.xls', '.pdf'];

export interface ImportStepLabel { short: string; full: string }

const extensionOf = (name: string) => (name.includes('.') ? `.${name.split('.').pop()!.toLowerCase()}` : '');

interface ImportUploadStepProps {
  /** Three numbered steps; phones show `short`, `sm` and up show `full`. */
  steps: readonly ImportStepLabel[];
  pasteId: string;
  pasteLabel: string;
  pastePlaceholder: string;
  /** What goes in the sheet, under the upload card. */
  guide: ReactNode;
  onFile: (file: File) => void;
  onTemplate: () => void;
  downloading: boolean;
  reading: boolean;
  error: string | null;
}

/** Shared first step of both sheet imports: step strip, drop or browse, paste from a spreadsheet, then the guide. */
export const ImportUploadStep = ({ steps, pasteId, pasteLabel, pastePlaceholder, guide, onFile, onTemplate, downloading, reading, error }: ImportUploadStepProps) => {
  const [dragOver, setDragOver] = useState(false);
  const [pasted, setPasted] = useState('');
  const table = useMemo(() => (pasted.trim() ? pastedRowsToCsv(pasted) : null), [pasted]);

  const takeFile = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPTED.includes(extensionOf(file.name))) {
      toast.error('Use a CSV, Excel or PDF file.');
      return;
    }
    onFile(file);
  };

  const readPasted = () => table && onFile(new File([table.csv], 'pasted-rows.csv', { type: 'text/csv' }));

  const pasteStatus = !pasted.trim()
    ? 'Include the header row'
    : table ? `${table.dataRows} row${table.dataRows === 1 ? '' : 's'} found` : 'Needs a header and 1 row';

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {error && <InlineError message={error} />}

      <div className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <ol className="flex items-center gap-2 sm:gap-4">
          {steps.map((s, i) => (
            <li key={s.full} className="flex min-w-0 items-center gap-1.5">
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-600 t-meta font-bold tabular-nums text-white">{i + 1}</span>
              <span className="t-meta font-display font-semibold text-text">
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.full}</span>
              </span>
            </li>
          ))}
        </ol>
        <Button type="button" variant="outline" size="sm" onClick={onTemplate} isLoading={downloading} className="shrink-0 max-sm:w-full pointer-coarse:h-11">
          Download template
        </Button>
      </div>

      <section aria-labelledby={`${pasteId}-title`} className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4">
        <h3 id={`${pasteId}-title`} className="t-card font-display font-bold text-text">Add your rows</h3>

        <label
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => { e.preventDefault(); setDragOver(false); takeFile(e.dataTransfer.files?.[0]); }}
          className={cn(
            'flex cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed px-4 py-4 text-center transition-colors duration-200 ease-out sm:py-7',
            'focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/30',
            dragOver ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:border-primary-400 hover:bg-surface-hover',
            reading && 'pointer-events-none opacity-60',
          )}
        >
          <input
            type="file"
            accept={ACCEPTED.join(',')}
            className="sr-only"
            onChange={(e) => { takeFile(e.target.files?.[0]); e.target.value = ''; }}
          />
          <span className="t-card font-display font-semibold text-text">
            {reading ? 'Reading…' : <>Drop file or <span className="text-primary-700 dark:text-primary-300">browse</span></>}
          </span>
          <span className="t-meta text-text-muted">CSV · Excel · PDF</span>
        </label>

        <div className="flex items-center gap-2 t-meta text-text-muted" aria-hidden>
          <span className="h-px flex-1 bg-border" />
          or paste from Excel / Sheets
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="flex flex-col gap-2">
          <textarea
            id={pasteId}
            aria-label={pasteLabel}
            value={pasted}
            onChange={(e) => setPasted(e.target.value)}
            rows={4}
            spellCheck={false}
            placeholder={pastePlaceholder}
            className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 font-mono text-base sm:text-sm text-text outline-none transition-colors duration-150 hover:border-border-hover focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/30"
          />
          <div className="flex items-center justify-between gap-2">
            <p className="t-meta text-text-muted">{pasteStatus}</p>
            <Button type="button" size="sm" onClick={readPasted} disabled={!table} isLoading={reading} className="shrink-0 pointer-coarse:h-11">
              Read rows
            </Button>
          </div>
        </div>
      </section>

      {guide}
    </div>
  );
};
