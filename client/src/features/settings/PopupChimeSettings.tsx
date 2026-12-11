import { BellRing, Play } from 'lucide-react';
import { SettingsCard } from './SettingsCard';
import { Button } from '../../components';
import { Switch } from '../../components/switch';
import { previewNotificationChime, useChimeMuted } from '../../lib/notificationChime';

export const PopupChimeSettings = () => {
  const [muted, setMuted] = useChimeMuted();

  return (
    <SettingsCard
      icon={BellRing}
      title="Popup sound"
      hint="A soft chime when a new notification pops up while KaryaOS is open. Checklist alarms keep their own tone."
    >
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="popup-chime-switch" className="t-card font-display font-semibold text-text">
          Chime when a notification pops up
        </label>
        <Switch id="popup-chime-switch" checked={!muted} onChange={(on) => setMuted(!on)} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={previewNotificationChime} className="max-sm:flex-1">
          <Play size={14} aria-hidden="true" />
          Play chime
        </Button>
      </div>
    </SettingsCard>
  );
};
