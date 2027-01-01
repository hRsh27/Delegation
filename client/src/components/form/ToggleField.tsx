import type { ReactNode } from 'react';
import { Switch } from '../switch';

interface ToggleFieldProps {
  id: string;
  label: ReactNode;
  description?: ReactNode;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  /** A button of its own before the switch, such as one that plays the sound. */
  aside?: ReactNode;
}

/** One setting with a switch, as a row of a `FormGroup`. */
export const ToggleField = ({ id, label, description, checked, onChange, disabled, aside }: ToggleFieldProps) => (
  <label
    htmlFor={id}
    className="flex min-h-13 cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors duration-150 ease-out pointer-fine:hover:bg-surface-hover/40 has-disabled:cursor-not-allowed has-disabled:opacity-60"
  >
    <span className="flex min-w-0 flex-1 flex-col">
      <span className="text-sm font-medium text-text max-sm:text-base">{label}</span>
      {description && <span className="t-meta leading-snug text-text-muted">{description}</span>}
    </span>
    {aside}
    <Switch id={id} checked={checked} onChange={onChange} disabled={disabled} className="shrink-0" />
  </label>
);
