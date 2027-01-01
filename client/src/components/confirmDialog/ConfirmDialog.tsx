import { useCallback, useState, type ReactNode } from 'react';
import { Check, CircleHelp, Trash2, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../button';
import { Modal } from '../modal';
import { ConfirmContext, type ConfirmOptions } from './confirmContext';

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

const LOOK: Record<NonNullable<ConfirmOptions['variant']>, { icon: LucideIcon; tint: string }> = {
  default: { icon: CircleHelp, tint: 'bg-primary-500/12 text-primary-700 dark:text-primary-300' },
  success: { icon: Check, tint: 'bg-success/12 text-success-strong dark:text-success' },
  danger: { icon: TriangleAlert, tint: 'bg-danger/12 text-danger' },
};

/** Red questions that take something away show a bin. */
const TAKES_AWAY = /^(delete|remove|discard)\b/i;

const QuestionIcon = ({ variant = 'default', confirmLabel = '' }: Pick<ConfirmOptions, 'variant' | 'confirmLabel'>) => {
  const { icon, tint } = LOOK[variant];
  const Icon = variant === 'danger' && TAKES_AWAY.test(confirmLabel) ? Trash2 : icon;
  return (
    <span className={cn('flex size-14 items-center justify-center rounded-full', tint)} aria-hidden="true">
      <Icon className="size-6" />
    </span>
  );
};

export const ConfirmDialogProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<ConfirmState | null>(null);
  // Keeps the words in place while the popup closes.
  const [shown, setShown] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => new Promise<boolean>((resolve) => {
    setState({ ...options, resolve });
    setShown(options);
  }), []);

  const answer = (result: boolean) => {
    state?.resolve(result);
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={!!state}
        onClose={() => answer(false)}
        title={shown?.title}
        description={shown?.description}
        size="sm"
        lead={<QuestionIcon variant={shown?.variant} confirmLabel={shown?.confirmLabel} />}
        footer={(
          <>
<Button variant="outline" onClick={() => answer(false)}>{shown?.cancelLabel ?? 'Cancel'}</Button>
<Button variant={shown?.variant && shown.variant !== 'default' ? shown.variant : 'primary'} onClick={() => answer(true)}>
              {shown?.confirmLabel ?? 'Confirm'}
            </Button>
</>
        )}
      />
    </ConfirmContext.Provider>
  );
};
