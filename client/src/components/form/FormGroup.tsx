import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface FormGroupProps {
  /** A few quiet words above the group. */
  title?: string;
  /** One line under the group, when the rows do not say it themselves. */
  note?: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Questions that belong together: one white block with a hairline between its rows. Every `Input`, `Textarea`,
 * `FormField` and `ToggleField` placed straight inside it becomes a row (`.form-group` in `index.css`).
 */
export const FormGroup = ({ title, note, className, children }: FormGroupProps) => {
  const titleId = useId();
  return (
    <section aria-labelledby={title ? titleId : undefined} className="flex min-w-0 flex-col gap-1.5">
      {title && <h3 id={titleId} className="px-4 text-sm font-medium text-text-muted">{title}</h3>}
      <div className={cn('form-group', className)}>{children}</div>
      {note && <p className="px-4 t-meta text-text-muted">{note}</p>}
    </section>
  );
};
