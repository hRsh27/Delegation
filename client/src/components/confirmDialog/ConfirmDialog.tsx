import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { cn } from '@/lib/utils';
import { Button } from '../button';

interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger' | 'success';
  /** On a phone: the quiet sheet, with the words on the left and both buttons on one line. */
  plain?: boolean;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

const ConfirmContext = createContext<((options: ConfirmOptions) => Promise<boolean>) | null>(null);

export const ConfirmDialogProvider = ({ children }: { children: ReactNode }) => {
  const [state, setState] = useState<ConfirmState | null>(null);
  const [shown, setShown] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setState({ ...options, resolve });
      setShown(options);
    });
  }, []);

  const handleClose = (result: boolean) => {
    state?.resolve(result);
    setState(null);
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Dialog open={!!state} onOpenChange={(open) => !open && handleClose(false)}>
        <DialogContent showCloseButton={false} className={cn('sm:max-w-sm', shown?.plain && 'max-sm:gap-4 max-sm:p-5')}>
          <DialogHeader className={shown?.plain ? 'gap-0.5 text-left' : undefined}>
            <DialogTitle>{shown?.title}</DialogTitle>
            {shown?.description && <DialogDescription>{shown.description}</DialogDescription>}
          </DialogHeader>
          <DialogFooter className={shown?.plain ? 'mt-0 flex-row gap-2 max-sm:[&>button]:h-11 max-sm:[&>button]:flex-1' : undefined}>
            <Button type="button" variant="outline" size="sm" onClick={() => handleClose(false)}>
              {shown?.cancelLabel ?? 'Cancel'}
            </Button>
            <Button
              type="button"
              variant={shown?.variant && shown.variant !== 'default' ? shown.variant : 'primary'}
              size="sm"
              onClick={() => handleClose(true)}
            >
              {shown?.confirmLabel ?? 'Confirm'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmDialogProvider');
  return ctx;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useOptionalConfirm = () => useContext(ConfirmContext);
