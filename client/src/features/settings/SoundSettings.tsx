import { ChevronDown, Download, Play } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Collapse } from '../../components/collapse';
import { FormGroup, ToggleField } from '../../components/form';
import { previewNotificationChime, useChimeMuted } from '../../lib/notificationChime';
import { TONE_URL, playAlarmTone, useAlarmMuted } from '../checklist/instance/useAlarmTone';

// A website can't choose the sound of a lock-screen notification, so on Android the person sets our tone
// as KaryaOS's notification sound once; iPhones always use their own sound.
const ANDROID_STEPS = [
  'Open phone Settings, then Apps, Chrome, Notifications.',
  'Under Sites, open karyaos.in, tap Sound and pick the downloaded sound (look under My sounds or Add).',
];

const PlayButton = ({ label, onPlay }: { label: string; onPlay: () => void }) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    onClick={onPlay}
    className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-background text-primary-700 outline-none transition-[background-color,scale] duration-150 ease-out hover:bg-surface-hover active:scale-[0.985] focus-visible:ring-2 focus-visible:ring-primary-500/40 dark:text-primary-300 pointer-fine:size-9"
  >
    <Play size={16} aria-hidden="true" />
  </button>
);

/** The two sounds of the app on this device, and how to hear the alarm on a locked Android phone. */
export const SoundSettings = () => {
  const [alarmMuted, setAlarmMuted] = useAlarmMuted();
  const [chimeMuted, setChimeMuted] = useChimeMuted();
  const [showSteps, setShowSteps] = useState(false);

  return (
    <FormGroup title="Sounds" note="An iPhone always uses its own sound on the lock screen. The alarm sound plays once KaryaOS is open.">
      <ToggleField id="alarm-tone-switch" label="Alarm sound" description="Rings until you answer" checked={!alarmMuted} onChange={(on) => setAlarmMuted(!on)} aside={<PlayButton label="Play the alarm sound" onPlay={playAlarmTone} />} />
      <ToggleField id="popup-chime-switch" label="Pop-up sound" description="One soft chime" checked={!chimeMuted} onChange={(on) => setChimeMuted(!on)} aside={<PlayButton label="Play the pop-up sound" onPlay={previewNotificationChime} />} />
      <div className="p-0">
        <button
          type="button"
          onClick={() => setShowSteps((v) => !v)}
          aria-expanded={showSteps}
          className="flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left text-sm font-medium text-text outline-none transition-colors duration-150 ease-out hover:bg-surface-hover/40 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-500/40 max-sm:text-base"
        >
          Use the alarm sound on a locked Android phone
          <ChevronDown size={16} aria-hidden="true" className={cn('shrink-0 text-text-light transition-transform duration-150', showSteps && 'rotate-180')} />
        </button>
        <Collapse open={showSteps}>
          <ol className="flex flex-col divide-y divide-border/50 border-t border-border/50 pl-4 text-sm text-text-secondary">
            <li className="flex min-h-13 items-center justify-between gap-3 py-2 pr-4">
              1. Download the sound.
              <a href={TONE_URL} download="KaryaOS alarm.wav" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border px-3.5 font-display font-semibold text-text outline-none transition-colors duration-150 ease-out hover:bg-surface-hover focus-visible:ring-2 focus-visible:ring-primary-500/40 pointer-coarse:h-11">
                <Download size={16} aria-hidden="true" />
                Download
              </a>
            </li>
            {ANDROID_STEPS.map((step, i) => <li key={step} className="py-3 pr-4">{i + 2}. {step}</li>)}
          </ol>
        </Collapse>
      </div>
    </FormGroup>
  );
};
