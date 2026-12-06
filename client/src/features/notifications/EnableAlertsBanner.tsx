import { useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { Button } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { usePushDevice } from './usePushDevice';

const DISMISS_KEY = 'tm-alerts-prompt-dismissed-at';
const DISMISS_DAYS = 2;

const recentlyDismissed = () => {
  try {
    const at = Number(localStorage.getItem(DISMISS_KEY));
    return Number.isFinite(at) && at > 0 && Date.now() - at < DISMISS_DAYS * 24 * 60 * 60_000;
  } catch {
    return false;
  }
};

export const EnableAlertsBanner = () => {
  const { isPreviewing } = useAuth();
  const [hidden, setHidden] = useState(recentlyDismissed);
  const push = usePushDevice();
  if (isPreviewing || hidden || !push.canOffer) return null;

  const dismiss = () => {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch { void 0; }
    setHidden(true);
  };

  return (
    <div role="region" aria-label="Turn on alerts" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-xl border border-primary-500/30 bg-primary-500/8 p-3 sm:flex">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-800 text-white" aria-hidden="true">
        <BellRing size={18} strokeWidth={2.25} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <p className="line-clamp-2 t-card font-display font-bold text-text">Get alerts on your phone</p>
        <p className="line-clamp-2 t-meta text-text-muted">Due tickets, delegations and checklists show up on your screen, even when the app is closed.</p>
      </div>
      <Button size="sm" onClick={() => void push.toggle(true)} isLoading={push.busy} className="shrink-0 justify-self-start pointer-coarse:h-11 max-sm:col-start-2 max-sm:row-start-2">Turn on</Button>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Not now"
        className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-muted outline-none transition-colors duration-150 hover:bg-surface-hover hover:text-text focus-visible:ring-2 focus-visible:ring-primary-500/40 max-sm:col-start-3 max-sm:row-start-1 pointer-fine:size-9"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  );
};
