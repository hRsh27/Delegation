import { useId, type ComponentProps, type ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAutoGrow } from '../../../../lib/useAutoGrow';

interface PhoneTextFieldProps extends Omit<ComponentProps<'textarea'>, 'value' | 'ref'> {
  label: string;
  value: string;
  error?: ReactNode;
  /** The title: larger, and Enter closes the keyboard because it stays one line of text. */
  isTitle?: boolean;
}

/** Text edited in place on a phone. It grows with what is typed, so nothing scrolls inside it. */
export const PhoneTextField = ({ label, value, error, isTitle = false, className, ...props }: PhoneTextFieldProps) => {
  const id = useId();
  const ref = useAutoGrow(value);
  return (
    <div className="flex flex-col gap-0.5 py-3 pr-4">
      <label htmlFor={id} className="t-meta font-medium text-text-muted">{label}</label>
      <textarea
        ref={ref}
        id={id}
        value={value}
        rows={1}
        enterKeyHint={isTitle ? 'done' : undefined}
        onKeyDown={isTitle ? (e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur(); } } : undefined}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        className={cn(
          'block w-full resize-none overflow-hidden bg-transparent text-text caret-primary-600 outline-none placeholder:font-normal placeholder:text-text-light disabled:text-text-light dark:caret-primary-300',
          isTitle ? 't-title font-display font-semibold' : 'text-base',
          className,
        )}
        {...props}
      />
      {error && (
        <div id={`${id}-error`} role="alert" className="flex items-center gap-1.5 pt-1 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}
    </div>
  );
};
