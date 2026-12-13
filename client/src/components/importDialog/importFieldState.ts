export type IssueTone = 'check' | 'fix';
export type FieldState = 'ok' | IssueTone;

export const ISSUE_TEXT: Record<IssueTone, string> = { check: 'text-late', fix: 'text-danger' };

export const FIELD_RING: Record<FieldState, string> = {
  ok: '',
  check: 'border-transparent ring-2 ring-late/60',
  fix: 'border-transparent ring-2 ring-danger/60',
};

export const IMPORT_INPUT =
  'h-10 w-full min-w-0 rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition-colors duration-150 placeholder:text-text-light hover:border-border-hover focus-visible:border-primary-500 focus-visible:ring-2 focus-visible:ring-primary-500/30 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:h-11';

export const requiredState = (value: string): FieldState => (value.trim() ? 'ok' : 'fix');

/** A name from the file: red when nothing matched it, amber when the match is a guess. */
export const matchState = (value: string, fileText: string | undefined, confidence: 'exact' | 'fuzzy' | 'none'): FieldState => {
  if (!value) return fileText ? 'fix' : 'ok';
  return confidence === 'fuzzy' ? 'check' : 'ok';
};

/** What an empty pick list says: the name from the file when nothing matched it. */
export const blankLabel = (fileText: string | undefined, fallback: string) => (fileText ? `Not found: ${fileText}` : fallback);
