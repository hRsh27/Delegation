import { useMemo, useState, type ReactNode } from 'react';
import { Button, InlineError } from '../../../../components';
import { ImportCard, ImportDropzone, ImportPaste } from '../../../../components/importDialog';
import { pastedRowsToCsv } from './pastedTable';

const ACCEPTED = ['.csv', '.xlsx', '.xls', '.pdf'];

export interface ImportStepLabel { short: string; full: string }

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
  const [pasted, setPasted] = useState('');
  const table = useMemo(() => (pasted.trim() ? pastedRowsToCsv(pasted) : null), [pasted]);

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

      <ImportCard id={`${pasteId}-title`} title="Add your rows">
        <ImportDropzone onFile={onFile} reading={reading} accept={ACCEPTED} />
        <ImportPaste
          id={pasteId}
          label={pasteLabel}
          placeholder={pastePlaceholder}
          value={pasted}
          onChange={setPasted}
          status={pasteStatus}
          canRead={!!table}
          reading={reading}
          onRead={readPasted}
        />
      </ImportCard>

      {guide}
    </div>
  );
};
