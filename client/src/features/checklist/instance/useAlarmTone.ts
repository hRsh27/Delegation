import { useEffect, useSyncExternalStore } from 'react';
import type { ChecklistAlarm } from '../../../api/checklistInstances';
import { unlockNotificationChime } from '../../../lib/notificationChime';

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

/** Unlocks the alarm tone and the popup chime on the first tap or key press of this page visit. */
export const installAlarmToneUnlock = (): (() => void) => {
  const events = ['pointerdown', 'keydown'] as const;
  const once = () => {
    events.forEach((e) => document.removeEventListener(e, once, true));
    unlockAlarmTone();
    unlockNotificationChime();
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

/** Longest the tone loops on one ring; the screen stays up and the next ring starts it again. */
export const LOOP_MAX_MS = 3 * 60_000;

let loopWanted = false;
let loopTimer: ReturnType<typeof setTimeout> | undefined;
let retryLoop: (() => void) | undefined;

const clearRetry = () => {
  if (!retryLoop) return;
  document.removeEventListener('pointerdown', retryLoop, true);
  document.removeEventListener('keydown', retryLoop, true);
  retryLoop = undefined;
};

/** Stops the looping tone. */
export const stopAlarmLoop = () => {
  loopWanted = false;
  clearTimeout(loopTimer);
  clearRetry();
  if (tone) {
    tone.loop = false;
    tone.pause();
  }
};

/** Rings the tone over and over, like an alarm clock, until stopAlarmLoop or LOOP_MAX_MS. */
const startAlarmLoop = () => {
  if (loopWanted) return;
  loopWanted = true;
  clearTimeout(loopTimer);
  loopTimer = setTimeout(stopAlarmLoop, LOOP_MAX_MS);
  const play = () => {
    clearRetry();
    if (!loopWanted) return;
    try {
      tone ??= new Audio(TONE_URL);
      unlocking = false;
      tone.muted = false;
      tone.loop = true;
      tone.currentTime = 0;
      // Before the first tap the browser refuses sound; ring on that tap instead.
      void tone.play().catch(() => {
        if (!loopWanted || retryLoop) return;
        retryLoop = play;
        document.addEventListener('pointerdown', play, true);
        document.addEventListener('keydown', play, true);
      });
    } catch {
      void 0;
    }
  };
  play();
};

/** Alarms whose ring is up on screen and not yet answered; module-level so a remount keeps them. */
let unanswered: ReadonlySet<string> = new Set();
const unansweredListeners = new Set<() => void>();
const setUnanswered = (next: ReadonlySet<string>) => {
  unanswered = next;
  unansweredListeners.forEach((cb) => cb());
};
const subscribeUnanswered = (cb: () => void) => {
  unansweredListeners.add(cb);
  return () => unansweredListeners.delete(cb);
};

/** Answers rings (Open, Snooze, Later): the alarm screen closes and the tone stops until the next ring. */
export const answerAlarms = (ids: readonly string[]) => {
  const next = new Set(unanswered);
  ids.forEach((id) => next.delete(id));
  setUnanswered(next);
};

/**
 * Rings each alarm on its beat (every 10 min for a run about to close, every 30 min for one that is due) while the app is
 * on screen. A ring puts the alarm on the full-screen alarm and loops the tone until the person answers it.
 * Returns the alarms ringing right now, most urgent first.
 */
export const useAlarmRings = (ringing: readonly ChecklistAlarm[], now: number) => {
  const [muted] = useAlarmMuted();
  // Coming back to the app (or opening it from an alarm on the lock screen) rings straight away, not on the next tick.
  const visible = useSyncExternalStore(subscribeVisibility, readVisible, () => false);
  const answerable = useSyncExternalStore(subscribeUnanswered, () => unanswered, () => unanswered);

  useEffect(() => {
    if (!visible) return;
    const at = Math.max(now, Date.now());
    const due = alarmsDue(ringing, lastRang, at);
    if (!due.length) return;
    due.forEach((a) => lastRang.set(a.instanceId, at));
    setUnanswered(new Set([...unanswered, ...due.map((a) => a.instanceId)]));
  }, [ringing, now, visible]);

  const onScreen = ringing.filter((a) => answerable.has(a.instanceId));
  const loud = onScreen.length > 0 && visible && !muted;
  useEffect(() => {
    if (loud) startAlarmLoop();
    else stopAlarmLoop();
  }, [loud]);
  useEffect(() => stopAlarmLoop, []);

  return onScreen;
};
