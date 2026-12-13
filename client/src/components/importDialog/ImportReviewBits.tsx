import { ImportIssue } from './ImportIssue';

const KEYS = [
  { key: 'check', dot: 'bg-late', text: 'Amber: a guess, please check' },
  { key: 'fix', dot: 'bg-danger', text: 'Red: needs fixing' },
] as const;

/** What the outline colours on the fields mean. */
export const ImportLegend = () => (
  <ul className="flex flex-wrap gap-x-4 gap-y-1 t-meta text-text-muted" aria-label="Field colours">
    {KEYS.map((k) => (
      <li key={k.key} className="flex items-center gap-1.5">
        <span className={`size-2 shrink-0 rounded-full ${k.dot}`} aria-hidden="true" />
        {k.text}
      </li>
    ))}
  </ul>
);

/** The labels found for a row, and the names that matched none. */
export const ImportLabels = ({ names, unmatched }: { names: readonly string[]; unmatched: readonly string[] }) => {
  if (!names.length && !unmatched.length) return <span className="text-text-muted lg:py-2.5">None</span>;
  return (
    <span className="flex flex-col gap-1 lg:py-2.5">
      {names.length > 0 && <span className="break-words text-text">{names.join(', ')}</span>}
      {unmatched.length > 0 && <ImportIssue tone="check">No label called {unmatched.join(', ')}</ImportIssue>}
    </span>
  );
};
