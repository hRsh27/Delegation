import { useState } from 'react';
import { AlarmClock, ChevronDown, Volume2, VolumeX, X } from 'lucide-react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { useNavigate } from 'react-router';
import { cn } from '@/lib/utils';
import { Button } from '../../../components';
import { ROW_GROUP_CLASS } from '../../../components/form';
import { useCloseOnBack } from '../../../lib/useCloseOnBack';
import type { AlarmSnoozeChoice, ChecklistAlarm } from '../../../api/checklistInstances';
import { AlarmRing } from './AlarmRing';
import { AlarmRow } from './AlarmRow';
import { ALARM_FILL, alarmFace, questionsLeft, snoozeOptions } from './alarmStatus';
import { SnoozeSheet } from './SnoozeSheet';
import { answerAlarms, useAlarmMuted } from './useAlarmTone';
import { useSnoozeAlarm } from './useAlarms';
import { useFrontLayer } from './useFrontLayer';

const ROUND_BUTTON =
  'flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full outline-none transition-colors duration-150 ease-out focus-visible:ring-2 [-webkit-tap-highlight-color:transparent]';
const ON_COLOUR = 'text-white hover:bg-white/15 focus-visible:ring-white';
const HEADING = 'px-1 text-sm font-display font-semibold text-text-secondary';
const NOT_NOW = 'Not now, remind me at the next ring';

interface ChecklistAlarmScreenProps {
  /** The alarms whose ring is up and not yet answered, most urgent first. */
  alarms: readonly ChecklistAlarm[];
  now: number;
}

/**
 * A ringing alarm, like a phone's alarm clock. Its colour says how urgent it is and the ring how long is left. It fills
 * a phone, and stands in the middle of a wide screen. The tone loops until it is answered; the cross brings it back on
 * the next ring.
 */
export const ChecklistAlarmScreen = ({ alarms, now }: ChecklistAlarmScreenProps) => {
  const navigate = useNavigate();
  const { snoozeFor, isPending } = useSnoozeAlarm();
  const [muted, setMuted] = useAlarmMuted();
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);
  const open = alarms.length > 0;

  const notNow = () => answerAlarms(alarms.map((a) => a.instanceId));
  useCloseOnBack(open, notNow);
  const layer = useFrontLayer(open, '[data-alarm-screen]');
  if (!open) return null;

  const alarm = alarms.find((a) => a.instanceId === pickedId) ?? alarms[0];
  const others = alarms.filter((a) => a !== alarm);
  const face = alarmFace(alarm, now);
  const options = snoozeOptions(alarm, now);
  const moreQuestions = alarm.openItems - alarm.openQuestions.length;
  const isWord = Number.isNaN(Number(face.figure));

  const openRun = () => {
    answerAlarms([alarm.instanceId]);
    navigate(`/checklists/${alarm.instanceId}`);
  };
  const snooze = (choice: AlarmSnoozeChoice) => {
    setChoosing(false);
    snoozeFor(alarm.instanceId, choice);
  };

  const soundLabel = muted ? 'Turn alarm sound on' : 'Mute alarm sound';
  const SoundIcon = muted ? VolumeX : Volume2;

  return (
    <DialogPrimitive.Root key={layer} open onOpenChange={(next) => !next && notNow()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[85] bg-black/50 animate-in fade-in duration-200 max-sm:hidden motion-reduce:animate-none" />
        <DialogPrimitive.Content
          data-alarm-screen
          role="alertdialog"
          aria-modal="true"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            (e.currentTarget as HTMLElement).querySelector<HTMLElement>('[data-alarm-open]')?.focus({ preventScroll: true });
          }}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => {
            if (!choosing) return;
            e.preventDefault();
            setChoosing(false);
          }}
          className="fixed inset-0 z-[85] flex flex-col overflow-clip bg-background text-text outline-none animate-in fade-in duration-200 motion-reduce:animate-none sm:m-auto sm:grid sm:h-[min(36rem,calc(100dvh-2rem))] sm:w-[calc(100%-2rem)] sm:max-w-3xl sm:grid-cols-[minmax(0,4fr)_minmax(0,5fr)] sm:grid-rows-[auto_minmax(0,1fr)_auto] sm:rounded-3xl sm:shadow-float sm:zoom-in-97 dark:sm:ring-1 dark:sm:ring-border"
        >
          {/* On a phone the colour and the questions scroll as one, so a short phone still reads every question; the buttons stay put. */}
          <div inert={choosing} className={cn('flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain sm:contents', ALARM_FILL[face.tone])}>
            <section aria-label="Time left" className={cn('relative flex shrink-0 flex-col items-center px-4 pt-[max(0.375rem,env(safe-area-inset-top))] pb-12 text-center text-white sm:row-span-3 sm:justify-center sm:overflow-y-auto sm:p-6', ALARM_FILL[face.tone])}>
              <div className="flex w-full items-center justify-between sm:absolute sm:top-4 sm:left-4 sm:w-auto">
                <button type="button" onClick={notNow} aria-label={NOT_NOW} className={cn(ROUND_BUTTON, ON_COLOUR, '-ml-2 sm:hidden')}>
                  <X size={18} aria-hidden="true" />
                </button>
                <span className="t-card font-display font-semibold sm:hidden">Checklist alarm</span>
                <button type="button" onClick={() => setMuted(!muted)} aria-pressed={muted} aria-label={soundLabel} title={soundLabel} className={cn(ROUND_BUTTON, ON_COLOUR, '-mr-2 bg-white/15 hover:bg-white/25 sm:mr-0')}>
                  <SoundIcon size={18} aria-hidden="true" />
                </button>
              </div>
              <AlarmRing share={face.share} className="mt-2 size-[clamp(8.5rem,23dvh,11.75rem)] sm:mt-0 sm:size-[clamp(8.5rem,30dvh,13.25rem)]">
                <span className="relative flex flex-col items-center">
                  <AlarmClock className={cn('mb-1 size-6', !muted && 'animate-[bell-ring_1s_ease-in-out_infinite] motion-reduce:animate-none')} aria-hidden="true" />
                  <span className={cn('font-figure leading-none font-bold tracking-tight tabular-nums', isWord ? 'text-5xl' : 'text-6xl')}>{face.figure}</span>
                  <span className="mt-1 text-sm font-semibold">{face.unit}</span>
                </span>
              </AlarmRing>
              <DialogPrimitive.Title className="mt-4 max-w-full text-2xl leading-tight font-display font-bold break-words">{alarm.title}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="mt-1 max-w-prose text-sm text-balance text-white">{face.line}</DialogPrimitive.Description>
            </section>

            <div className="hidden items-center justify-between pt-3 pr-3 pl-5 sm:flex">
              <h2 className="t-section font-display font-semibold">Checklist alarm</h2>
              <button type="button" onClick={notNow} aria-label={NOT_NOW} title={NOT_NOW} className={cn(ROUND_BUTTON, 'bg-surface text-text-muted hover:bg-surface-hover hover:text-text focus-visible:ring-primary-500/40 pointer-fine:size-9')}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="relative -mt-7 flex flex-1 flex-col gap-4 rounded-t-3xl bg-background px-3 pt-5 pb-2 sm:mt-0 sm:min-h-0 sm:overflow-y-auto sm:rounded-none sm:px-5 sm:pt-2 custom-scrollbar">
              <section aria-labelledby="alarm-questions" className="flex flex-col gap-2">
                <h3 id="alarm-questions" className={HEADING}>{questionsLeft(alarm.openItems)}</h3>
                <ul className={ROW_GROUP_CLASS}>
                  {alarm.openQuestions.map((label, i) => (
                    <li key={`${i}-${label}`} className="flex min-h-11 items-center gap-3 py-2.5 pr-4 text-sm font-medium">
                      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-text-light" />
                      <span className="min-w-0 break-words">{label}</span>
                    </li>
                  ))}
                  {moreQuestions > 0 && <li className="py-2.5 pr-4 text-sm text-text-muted">{moreQuestions} more in the checklist</li>}
                </ul>
              </section>
              {others.length > 0 && (
                <section aria-labelledby="alarm-others" className="flex flex-col gap-2 max-sm:order-first">
                  <h3 id="alarm-others" className={HEADING}>Also ringing <span className="font-medium text-text-light">{others.length}</span></h3>
                  <ul className={ROW_GROUP_CLASS}>
                    {others.map((other) => <AlarmRow key={other.instanceId} alarm={other} now={now} onOpen={() => setPickedId(other.instanceId)} />)}
                  </ul>
                </section>
              )}
            </div>
          </div>

          <div className="relative flex shrink-0 gap-2.5 bg-background px-3 pt-2 pb-[max(1rem,var(--safe-bottom))] max-sm:static sm:px-5 sm:pb-5">
            {options.length > 0 && (
              <Button
                variant="outline"
                size="lg"
                disabled={isPending}
                aria-expanded={options.length > 1 ? choosing : undefined}
                onClick={() => (options.length > 1 ? setChoosing((v) => !v) : snooze(options[0].choice))}
                className="h-12 min-w-32 bg-surface text-text sm:h-11 sm:text-sm"
              >
                {options.length > 1 ? 'Snooze' : `Snooze ${options[0].label.replace(/^In /, '')}`}
                {options.length > 1 && <ChevronDown className="ml-1.5 max-sm:hidden" aria-hidden="true" />}
              </Button>
            )}
            <Button data-alarm-open size="lg" onClick={openRun} className="h-12 min-w-0 flex-1 sm:h-11 sm:text-sm">
              {alarm.asHead ? 'Complete it' : 'Open checklist'}
            </Button>
            {choosing && <SnoozeSheet options={options} busy={isPending} onPick={snooze} onClose={() => setChoosing(false)} />}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
