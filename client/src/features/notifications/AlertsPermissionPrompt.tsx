import { useEffect, useState } from 'react';
import { AlarmClock } from 'lucide-react';
import { Button, Modal } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { deviceWord } from '../../lib/deviceWord';
import { unlockNotificationChime } from '../../lib/notificationChime';
import { unlockAlarmTone } from '../checklist/instance/useAlarmTone';
import { alertsPromptDismissed, dismissAlertsPrompt } from './alertsPromptDismiss';
import { usePushDevice } from './usePushDevice';

// Like a store app's first-run question: explain why first, and only then let the browser show its own Allow pop-up.
// A browser shows that pop-up only once, so asking cold would waste it on a "Block".
const SHOW_AFTER_MS = 1200;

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
  const device = deviceWord();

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
      lead={(
        <span className="flex size-16 items-center justify-center rounded-full bg-alarm-soon text-white" aria-hidden="true">
          <AlarmClock className="size-8" />
        </span>
      )}
      title={`Allow alarms on this ${device}?`}
      description={`It rings when a checklist is due or about to close. Your ${device === 'computer' ? 'browser' : device} asks once more. ${device === 'computer' ? 'Click' : 'Tap'} Allow there too.`}
      footer={(
        <>
          <Button variant="outline" disabled={push.busy} onClick={notNow}>Not now</Button>
          <Button isLoading={push.busy} onClick={() => void allow()}>Allow</Button>
        </>
      )}
    />
  );
};
