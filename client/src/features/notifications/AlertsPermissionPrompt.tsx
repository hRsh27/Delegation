import { useEffect, useState } from 'react';
import { AlarmClock, BellRing, Volume2 } from 'lucide-react';
import { Button, Modal } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { unlockAlarmTone } from '../checklist/instance/useAlarmTone';
import { unlockNotificationChime } from '../../lib/notificationChime';
import { usePushDevice } from './usePushDevice';
import { alertsPromptDismissed, dismissAlertsPrompt } from './alertsPromptDismiss';

// Like a store app's first-run question: explain why first, and only then let the browser show its own Allow pop-up.
// A browser shows that pop-up only once, so asking cold would waste it on a "Block".
const SHOW_AFTER_MS = 1200;

const POINTS = [
  { icon: AlarmClock, text: 'Alarms when a checklist is due or about to close, even with the app closed.' },
  { icon: Volume2, text: 'The KaryaOS tone rings while the app is open.' },
];

export const AlertsPermissionPrompt = () => {
  const { isPreviewing } = useAuth();
  const push = usePushDevice();
  const [skipped, setSkipped] = useState(alertsPromptDismissed);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setReady(true), SHOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  const open = ready && !skipped && !isPreviewing && push.canOffer;

  const notNow = () => {
    if (push.busy) return;
    dismissAlertsPrompt();
    setSkipped(true);
  };

  const allow = async () => {
    unlockAlarmTone();
    unlockNotificationChime();
    await push.toggle(true);
    setSkipped(true);
  };

  return (
    <Modal
      open={open}
      onClose={notNow}
      size="sm"
      title="Allow alarms on this device?"
      description="Tap Allow here, then Allow again on the next pop-up."
      icon={<BellRing size={18} aria-hidden />}
      bodyClassName="flex flex-col gap-3"
      footer={(
        <div className="flex w-full items-center gap-2 sm:justify-end">
          <Button size="sm" variant="outline" className="flex-1 sm:flex-none" disabled={push.busy} onClick={notNow}>Not now</Button>
          <Button size="sm" className="flex-1 sm:flex-none" isLoading={push.busy} onClick={() => void allow()}>Allow</Button>
        </div>
      )}
    >
      <ul className="flex flex-col gap-3">
        {POINTS.map(({ icon: Icon, text }) => (
          <li key={text} className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-500/10 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300" aria-hidden="true">
              <Icon size={16} strokeWidth={2.25} />
            </span>
            <p className="min-w-0 pt-1 text-sm text-text-secondary">{text}</p>
          </li>
        ))}
      </ul>
    </Modal>
  );
};
