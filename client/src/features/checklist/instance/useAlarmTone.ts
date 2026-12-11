import { useEffect, useSyncExternalStore } from 'react';
import type { ChecklistAlarm } from '../../../api/checklistInstances';

// The in-app alarm tone: rings once when an alarm starts and again on the same beat as the phone alert
// (every 10 min for a run about to close, every 30 min for one that is due), until it is done or snoozed.

const TONE_URL = '/sounds/checklist-alarm.wav';
const REPEAT_MS: Record<ChecklistAlarm['kind'], number> = { CLOSING: 10 * 60_000, DUE: 30 * 60_000 };
const MUTE_KEY = 'tm-alarm-sound';
const MUTE_EVENT = 'tm-alarm-sound-change';

/** When each alarm last rang here; module-level so a remount doesn't ring it again straight away. */
const lastRang = new Map<string, number>();
let tone: HTMLAudioElement | null = null;

const readMuted = () => {
  try {
    return localStorage.getItem(MUTE_KEY) === 'off';
  } catch {
    return false;
  }
};

const setMuted = (muted: boolean) => {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'off' : 'on');
  } catch {
    void 0;
  }
  if (muted) tone?.pause();
  window.dispatchEvent(new Event(MUTE_EVENT));
};

const subscribe = (cb: () => void) => {
  window.addEventListener(MUTE_EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(MUTE_EVENT, cb);
    window.removeEventListener('storage', cb);
  };
};

export const useAlarmMuted = (): [boolean, (muted: boolean) => void] => [useSyncExternalStore(subscribe, readMuted, () => false), setMuted];

/** The alarms whose turn it is to ring at `now`. */
export const alarmsDue = (alarms: readonly ChecklistAlarm[], rang: ReadonlyMap<string, number>, now: number) =>
  alarms.filter((a) => {
    const at = rang.get(a.instanceId);
    return at === undefined || now - at >= REPEAT_MS[a.kind];
  });

const play = () => {
  try {
    tone ??= new Audio(TONE_URL);
    tone.currentTime = 0;
    // Browsers refuse sound until the person has tapped the page once; the banner still shows.
    void tone.play().catch(() => undefined);
  } catch {
    void 0;
  }
};

export const useAlarmTone = (ringing: readonly ChecklistAlarm[], now: number) => {
  const [muted] = useAlarmMuted();
  useEffect(() => {
    if (muted || typeof document === 'undefined' || document.visibilityState !== 'visible') return;
    const due = alarmsDue(ringing, lastRang, now);
    if (!due.length) return;
    due.forEach((a) => lastRang.set(a.instanceId, now));
    play();
  }, [ringing, now, muted]);
};
