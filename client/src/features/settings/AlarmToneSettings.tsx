import { AlarmClock, Download, Play } from 'lucide-react';
import { SettingsCard } from './SettingsCard';
import { Button } from '../../components';
import { Switch } from '../../components/switch';
import { TONE_URL, playAlarmTone, useAlarmMuted } from '../checklist/instance/useAlarmTone';

// A website can't choose the sound of a lock-screen notification, so on Android the person sets our tone
// as KaryaOS's notification sound once; iPhones always use their own sound.
const DOWNLOAD_CLASS =
  'inline-flex h-8 pointer-coarse:h-11 items-center justify-center gap-1.5 rounded-md border border-border bg-transparent px-3 t-meta font-medium text-text-secondary transition-all duration-200 ease-in-out hover:border-border-hover hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.985] max-sm:flex-1';

const ANDROID_STEPS = [
  'Download the tone below.',
  'Open phone Settings, then Apps, Chrome, Notifications.',
  'Under Sites, open karyaos.in, tap Sound and pick the downloaded tone (look under My sounds or Add).',
];

export const AlarmToneSettings = () => {
  const [muted, setMuted] = useAlarmMuted();

  return (
    <SettingsCard
      icon={AlarmClock}
      title="Alarm tone"
      hint="iPhones always use their own notification sound on the lock screen; the tone still plays once KaryaOS is open."
    >
      <div className="flex items-center justify-between gap-4">
        <label htmlFor="alarm-tone-switch" className="t-card font-display font-semibold text-text">
          Ring in the app when an alarm starts
        </label>
        <Switch id="alarm-tone-switch" checked={!muted} onChange={(on) => setMuted(!on)} />
      </div>
      <div className="flex flex-col gap-2">
        <p className="t-meta font-display font-semibold text-text-secondary">Ring with this tone on a locked Android phone</p>
        <ol className="flex list-decimal flex-col gap-1 pl-5 t-meta text-text-muted">
          {ANDROID_STEPS.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={playAlarmTone} className="max-sm:flex-1">
          <Play size={14} aria-hidden="true" />
          Play tone
        </Button>
        <a href={TONE_URL} download="KaryaOS alarm.wav" className={DOWNLOAD_CLASS}>
          <Download size={14} aria-hidden="true" />
          Download tone
        </a>
      </div>
    </SettingsCard>
  );
};
