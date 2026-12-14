import { Button } from '../button';
import { ImportIssue } from './ImportIssue';

interface ImportFooterProps {
  onBack: () => void;
  label: string;
  onSubmit: () => void;
  disabled: boolean;
  isPending: boolean;
  /** Why the button is off, in plain words. */
  blocker?: string | null;
}

export const ImportFooter = ({ onBack, label, onSubmit, disabled, isPending, blocker }: ImportFooterProps) => (
  <div className="flex w-full flex-col gap-2">
    {blocker && <div className="flex sm:justify-end" role="status"><ImportIssue tone="fix">{blocker}</ImportIssue></div>}
    <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
      <Button variant="outline" onClick={onBack} disabled={isPending} className="max-sm:h-11">Choose another file</Button>
      <Button onClick={onSubmit} disabled={disabled} isLoading={isPending} className="max-sm:h-11">{label}</Button>
    </div>
  </div>
);
