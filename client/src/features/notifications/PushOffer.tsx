import { BellRing } from 'lucide-react';
import { Button } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { usePushDevice } from './usePushDevice';

export const PushOffer = () => {
  const { isPreviewing } = useAuth();
  const push = usePushDevice();
  if (isPreviewing || !push.canOffer) return null;

  return (
    <div className="flex items-center gap-3 px-4 py-2 border-b border-border/60 bg-primary-500/8 shrink-0">
      <BellRing className="size-4 shrink-0 text-primary-600 dark:text-primary-300" strokeWidth={2.25} aria-hidden="true" />
      <p className="min-w-0 flex-1 t-meta font-display font-semibold text-text">Alerts are off on this device</p>
      <Button size="sm" onClick={() => void push.toggle(true)} isLoading={push.busy} className="shrink-0 pointer-coarse:h-11">Turn on</Button>
    </div>
  );
};
