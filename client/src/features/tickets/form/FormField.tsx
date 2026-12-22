import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

interface FormFieldProps {
  label: string;
  icon?: ReactNode;
  required?: boolean;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
}

export const FormField = ({ label, icon, required, optional, hint, error, htmlFor, children }: FormFieldProps) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={htmlFor} className="flex items-center gap-1.5 t-label [&_svg]:size-4">
      {icon}
      {label}
      {required && <span className="text-danger" aria-hidden>*</span>}
      {optional && <span className="font-normal text-text-light">(optional)</span>}
    </label>
    {children}
    {error ? (
      <p className="flex items-center gap-1.5 text-sm font-medium text-danger" role="alert"><AlertCircle className="size-4 shrink-0" aria-hidden />{error}</p>
    ) : hint ? (
      <p className="hidden sm:block t-meta text-text-muted font-display">{hint}</p>
    ) : null}
  </div>
);

export const StepHeading = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="flex min-w-0 flex-col">
    <h3 className="t-card font-display font-semibold text-text">{title}</h3>
    {/* Phones keep the title only; the hint under it is for wider screens. */}
    {subtitle && <p className="t-meta font-display text-text-muted max-sm:hidden">{subtitle}</p>}
  </div>
);
