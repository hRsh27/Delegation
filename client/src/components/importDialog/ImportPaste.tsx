import { Button } from '../button';

interface ImportPasteProps {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  status: string;
  canRead: boolean;
  reading: boolean;
  onRead: () => void;
}

/** "Or paste from Excel / Sheets", under the upload box. */
export const ImportPaste = ({ id, label, placeholder, value, onChange, status, canRead, reading, onRead }: ImportPasteProps) => (
  <>
    <div className="flex items-center gap-2 t-meta text-text-muted" aria-hidden>
      <span className="h-px flex-1 bg-border" />
      or paste from Excel / Sheets
      <span className="h-px flex-1 bg-border" />
    </div>
    <div className="flex flex-col gap-2">
      <textarea
        id={id}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
        spellCheck={false}
        placeholder={placeholder}
        className="w-full resize-y rounded-lg border border-border bg-surface px-3 py-2 font-mono text-sm text-text outline-none placeholder:font-sans placeholder:text-text-light transition-colors duration-150 hover:border-border-hover focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/30"
      />
      <div className="flex items-center justify-between gap-2">
        <p className="t-meta text-text-muted" aria-live="polite">{status}</p>
        <Button size="sm" onClick={onRead} disabled={!canRead} isLoading={reading} className="shrink-0">
          Read rows
        </Button>
      </div>
    </div>
  </>
);
