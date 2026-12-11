import { useEffect, useSyncExternalStore } from 'react';
import type { ChecklistAlarm } from '../../../api/checklistInstances';

// The in-app alarm tone: rings once when an alarm starts and again on the same beat as the phone alert
// (every 10 min for a run about to close, every 30 min for one that is due), until it is done or snoozed.

export const TONE_URL = '/sounds/checklist-alarm.wav';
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

const subscribeVisibility = (cb: () => void) => {
  document.addEventListener('visibilitychange', cb);
  return () => document.removeEventListener('visibilitychange', cb);
};
const readVisible = () => document.visibilityState === 'visible';

let unlocking = false;

/**
 * Browsers only let a page play sound after the person has tapped it. Playing the tone silently on that first tap
 * (or on "Allow") unlocks it, so a later alarm can ring without another tap; iPhones need this most.
 */
export const unlockAlarmTone = () => {
  try {
    tone ??= new Audio(TONE_URL);
    if (!tone.paused) return;
    const audio = tone;
    unlocking = true;
    audio.muted = true;
    void audio.play()
      .then(() => { if (unlocking) { audio.pause(); audio.currentTime = 0; } })
      .catch(() => undefined)
      .finally(() => { if (unlocking) { audio.muted = false; unlocking = false; } });
  } catch {
    void 0;
  }
};

/** Unlocks the tone on the first tap or key press of this page visit. */
export const installAlarmToneUnlock = (): (() => void) => {
  const events = ['pointerdown', 'keydown'] as const;
  const once = () => {
    events.forEach((e) => document.removeEventListener(e, once, true));
    unlockAlarmTone();
  };
  events.forEach((e) => document.addEventListener(e, once, true));
  return () => events.forEach((e) => document.removeEventListener(e, once, true));
};

/** Plays the tone once; also the preview in Settings. */
export const playAlarmTone = () => {
  try {
    tone ??= new Audio(TONE_URL);
    unlocking = false;
    tone.muted = false;
    tone.currentTime = 0;
    // Browsers refuse sound until the person has tapped the page once; the banner still shows.
    void tone.play().catch(() => undefined);
  } catch {
    void 0;
  }
};

export const useAlarmTone = (ringing: readonly ChecklistAlarm[], now: number) => {
  const [muted] = useAlarmMuted();
  // Coming back to the app (or opening it from an alarm on the lock screen) rings straight away, not on the next tick.
  const visible = useSyncExternalStore(subscribeVisibility, readVisible, () => false);
  useEffect(() => {
    if (muted || !visible) return;
    const at = Math.max(now, Date.now());
    const due = alarmsDue(ringing, lastRang, at);
    if (!due.length) return;
    due.forEach((a) => lastRang.set(a.instanceId, at));
    playAlarmTone();
  }, [ringing, now, muted, visible]);
};
