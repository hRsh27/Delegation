import type { ReactNode } from 'react';
import { Button } from '../../../components';
import { RowGroup } from '../../../components/form';
import { ImportIssue } from '../../../components/importDialog';
import { StepHead } from './UserImportParts';

export interface ReviewLine {
  label: string;
  value: ReactNode;
  detail?: string | false;
  /** Something worth a last look. */
  warning?: string | false;
  onChange?: () => void;
}

/** What is about to happen, in one sentence and a few facts. */
export const UserImportReview = ({ summary, lines }: { summary: string; lines: readonly ReviewLine[] }) => (
  <div className="flex flex-col gap-4">
    <StepHead title={summary} hint="Nobody is added until you press the button below." />
    <RowGroup className="pr-2">
      {lines.map(({ label, value, detail, warning, onChange }) => (
        <div key={label} className="flex items-center gap-2 py-2.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="t-meta text-text-muted">{label}</span>
            <span className="break-words t-card font-semibold text-text">{value}</span>
            {detail && <span className="t-meta text-text-secondary">{detail}</span>}
            {warning && <ImportIssue tone="check">{warning}</ImportIssue>}
          </div>
          {onChange && <Button type="button" variant="ghost" size="sm" aria-label={`Change ${label.toLowerCase()}`} onClick={onChange} className="shrink-0 pointer-coarse:h-11">Change</Button>}
        </div>
      ))}
    </RowGroup>
  </div>
);
