import { useState } from 'react';
import { BellOff, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../../components';
import { CARD_CLASS } from '../../components/card';
import { useAuth } from '../../context/AuthContext';
import { deviceWord } from '../../lib/deviceWord';
import { alertsPromptDismissed, dismissAlertsPrompt } from './alertsPromptDismiss';
import { usePushDevice } from './usePushDevice';

/** Offers to turn alerts on where this device can show them and does not yet. Home can put it away for a few days. */
export const AlertsOffCard = ({ canDismiss = false }: { canDismiss?: boolean }) => {
  const { isPreviewing } = useAuth();
  const [hidden, setHidden] = useState(() => canDismiss && alertsPromptDismissed());
  const push = usePushDevice();
  if (isPreviewing || hidden || !push.canOffer) return null;

  const dismiss = () => {
    dismissAlertsPrompt();
    setHidden(true);
  };

  return (
    <section aria-label="Turn on alerts" className={cn(CARD_CLASS, 'flex items-center gap-3 p-3')}>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-700 dark:text-primary-200" aria-hidden="true">
        <BellOff size={20} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="t-card font-display font-semibold text-text">Alerts are off on this {deviceWord()}</h2>
        <p className="t-meta text-text-muted">You hear nothing when the app is closed.</p>
      </div>
      <Button size="sm" onClick={() => void push.toggle(true)} isLoading={push.busy} className="shrink-0 pointer-coarse:h-11">Turn on</Button>
      {canDismiss && (
        <button
          type="button"
          onClick={dismiss}
          aria-label="Not now"
          className="-mr-1.5 -ml-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 ease-out hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-fine:size-9"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </section>
  );
};
