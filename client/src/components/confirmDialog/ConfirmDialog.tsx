import { useCallback, useState, type ReactNode } from 'react';
import { Button } from '../button';
import { Modal } from '../modal';
import { ConfirmContext, type ConfirmOptions } from './confirmContext';

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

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
        bodyClassName="hidden"
        footer={(
          <>
            <Button variant="outline" onClick={() => answer(false)}>{shown?.cancelLabel ?? 'Cancel'}</Button>
            <Button variant={shown?.variant && shown.variant !== 'default' ? shown.variant : 'primary'} onClick={() => answer(true)}>
              {shown?.confirmLabel ?? 'Confirm'}
            </Button>
          </>
        )}
      >
        {null}
      </Modal>
    </ConfirmContext.Provider>
  );
};
