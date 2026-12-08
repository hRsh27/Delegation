import { useMemo, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Download, Upload } from 'lucide-react';
import { Button, InlineError, Segmented } from '../../../../components';
import { cn } from '@/lib/utils';
import { pastedRowsToCsv } from './pastedTable';
import { PASTE_PLACEHOLDER } from './answerTypes';
import { TemplateGuide } from './AnswerTypeControls';

const ACCEPTED_EXTENSIONS = '.csv,.xlsx,.xls,.pdf';

type Source = 'file' | 'paste';

const SOURCE_OPTIONS: { value: Source; label: string }[] = [
  { value: 'file', label: 'Upload file' },
  { value: 'paste', label: 'Paste rows' },
];

interface CreateImportUploadStepProps {
  onFile: (file: File) => void;
  onTemplate: () => void;
  downloading: boolean;
  reading: boolean;
  error: string | null;
}

const Step = ({ n, title, text, children }: { n: number; title: string; text: string; children?: ReactNode }) => (
  <li className="flex items-start gap-3 p-3 sm:p-4">
    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary-600 t-meta font-bold tabular-nums text-white">{n}</span>
    <div className="flex min-w-0 flex-col items-start gap-1">
      <p className="t-card font-display font-semibold text-text">{title}</p>
      <p className="t-meta text-text-secondary">{text}</p>
      {children}
    </div>
  </li>
);

export const CreateImportUploadStep = ({ onFile, onTemplate, downloading, reading, error }: CreateImportUploadStepProps) => {
  const [source, setSource] = useState<Source>('file');
  const [dragOver, setDragOver] = useState(false);
  const [pasted, setPasted] = useState('');
  const pastedTable = useMemo(() => (pasted.trim() ? pastedRowsToCsv(pasted) : null), [pasted]);

  const onDrop: React.DragEventHandler<HTMLLabelElement> = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const ext = file.name.includes('.') ? `.${file.name.split('.').pop()!.toLowerCase()}` : '';
    if (!ACCEPTED_EXTENSIONS.split(',').includes(ext)) {
      toast.error('That file type is not supported. Use CSV, Excel or PDF.');
      return;
    }
    onFile(file);
  };

  const readPasted = () => {
    if (pastedTable) onFile(new File([pastedTable.csv], 'pasted-rows.csv', { type: 'text/csv' }));
  };

  return (
    <div className="flex flex-col gap-4">
      {error && <InlineError message={error} />}

      <ol className="grid grid-cols-1 divide-y divide-border/70 rounded-lg border border-border bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Step n={1} title="Get the template" text="It has dropdowns for type, answer, person and store.">
          <Button type="button" variant="outline" size="sm" onClick={onTemplate} isLoading={downloading} className="pointer-coarse:h-11">
            <Download size={14} aria-hidden />
            Download template
          </Button>
        </Step>
        <Step n={2} title="Fill one question per row" text="Rows with the same Checklist Name and Type become one checklist." />
        <Step n={3} title="Upload and check" text="You review every checklist before anything is created." />
      </ol>

      <section aria-labelledby="create-import-add" className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-3 sm:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <h3 id="create-import-add" className="t-card font-display font-bold text-text">Add your rows</h3>
          <Segmented
            label="How to add rows"
            options={SOURCE_OPTIONS}
            value={source}
            onChange={setSource}
            className="max-sm:w-full max-sm:[&>button]:flex-1"
          />
        </div>

        {source === 'file' ? (
          <label
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              'flex min-h-36 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors duration-200 ease-out',
              'focus-within:border-primary-500 focus-within:ring-2 focus-within:ring-primary-500/30',
              dragOver ? 'border-primary-500 bg-primary-500/5' : 'border-border hover:border-primary-400 hover:bg-surface-hover',
              reading && 'pointer-events-none opacity-60',
            )}
          >
            <input
              type="file"
              accept={ACCEPTED_EXTENSIONS}
              className="sr-only"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''; }}
            />
            <span className="flex items-center gap-1.5 t-card font-display font-semibold text-text">
              <Upload size={15} aria-hidden className="text-primary-600" />
              {reading ? 'Reading file…' : 'Drop the filled template here'}
            </span>
            <span className="t-meta text-text-muted">
              or <span className="font-semibold text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">browse</span> · CSV or Excel works best, PDF is less reliable
            </span>
          </label>
        ) : (
          <div className="flex flex-col gap-2">
            <label htmlFor="create-import-paste" className="t-meta text-text-secondary">
              Copy the cells from Excel or Google Sheets, including the header row, and paste them here.
            </label>
            <textarea
              id="create-import-paste"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              rows={5}
              spellCheck={false}
              placeholder={PASTE_PLACEHOLDER}
              className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-text outline-none transition-colors duration-150 hover:border-border-hover focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/30"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="t-meta text-text-muted">
                {!pasted.trim() ? 'Nothing pasted yet.' : pastedTable ? `${pastedTable.dataRows} row${pastedTable.dataRows === 1 ? '' : 's'} found.` : 'Paste a header row and at least one row under it.'}
              </p>
              <Button type="button" size="sm" onClick={readPasted} disabled={!pastedTable} isLoading={reading} className="pointer-coarse:h-11">
                Read pasted rows
              </Button>
            </div>
          </div>
        )}
      </section>

      <TemplateGuide />
    </div>
  );
};
