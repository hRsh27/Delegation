import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FormFieldProps {
  htmlFor?: string;
  label: ReactNode;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  warning?: ReactNode;
  error?: string;
  /** For a wide control, such as day buttons: the label stays above it inside a `FormGroup` too. */
  stack?: boolean;
  children: ReactNode;
  /** Names the row in the page (`data-field`), so a form can scroll to the one that needs attention. */
  name?: string;
  className?: string;
}

/** One question of a form. Inside a `FormGroup` it is a row, its name on the left; anywhere else the name sits above the field. */
export const FormField = ({ htmlFor, label, required, optional, hint, warning, error, stack = false, name, children, className }: FormFieldProps) => (
  <div data-field={name} className={cn('flex w-full min-w-0 flex-col gap-1.5', stack ? 'form-stack' : 'form-row', className)}>
    <label htmlFor={htmlFor} className="t-label">
      {label}
      {required && <span className="text-danger" aria-hidden> *</span>}
      {optional && <span className="font-normal text-text-light"> (optional)</span>}
    </label>
    {children}
    {error && (
      <p role="alert" className="flex items-center gap-1.5 text-sm font-medium text-danger animate-in slide-in-from-top-1 fade-in duration-200">
        <AlertCircle className="size-4 shrink-0" aria-hidden />
        {error}
      </p>
    )}
    {warning && (
      <p className="flex items-start gap-1.5 t-meta text-warning">
        <AlertCircle className="size-4 shrink-0 mt-px" aria-hidden />
        <span>{warning}</span>
      </p>
    )}
    {hint && <p className="t-meta text-text-muted">{hint}</p>}
  </div>
);
