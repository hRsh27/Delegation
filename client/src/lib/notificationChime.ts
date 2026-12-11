import { useSyncExternalStore } from 'react';

// A short, calm two-note chime for in-app notification popups. Checklist alarms keep their own looping tone.

export const CHIME_URL = '/sounds/notification-chime.wav';
const MUTE_KEY = 'tm-chime-sound';
const MUTE_EVENT = 'tm-chime-sound-change';
/** A burst of notifications (one action notifying several things) chimes once, not once per popup. */
const QUIET_GAP_MS = 2500;

let chime: HTMLAudioElement | null = null;
let lastChimeAt = 0;
let unlocking = false;

const audio = () => {
  chime ??= new Audio(CHIME_URL);
  return chime;
};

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

export const useChimeMuted = (): [boolean, (muted: boolean) => void] => [useSyncExternalStore(subscribe, readMuted, () => false), setMuted];

/** Plays the chime silently once inside a tap, so browsers (iPhones most) let it ring later without one. */
export const unlockNotificationChime = () => {
  try {
    const a = audio();
    if (!a.paused) return;
    unlocking = true;
    a.muted = true;
    void a.play()
      .then(() => { if (unlocking) { a.pause(); a.currentTime = 0; } })
      .catch(() => undefined)
      .finally(() => { if (unlocking) { a.muted = false; unlocking = false; } });
  } catch {
    void 0;
  }
};

const ring = () => {
  try {
    const a = audio();
    unlocking = false;
    a.muted = false;
    a.currentTime = 0;
    // Before the person's first tap the browser refuses sound; the popup still shows.
    void a.play().catch(() => undefined);
  } catch {
    void 0;
  }
};

/** Chimes for a new popup while the app is on screen, unless turned off in Settings. */
export const playNotificationChime = () => {
  if (readMuted() || document.visibilityState !== 'visible') return;
  const now = Date.now();
  if (now - lastChimeAt < QUIET_GAP_MS) return;
  lastChimeAt = now;
  ring();
};

/** The Settings preview: always plays. */
export const previewNotificationChime = ring;
