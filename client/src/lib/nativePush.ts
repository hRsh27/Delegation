import { Capacitor } from '@capacitor/core';
import { PushNotifications, type Token } from '@capacitor/push-notifications';
import { notificationApi, type AppPushPlatform } from '../api/notifications';

// Alerts for the KaryaOS store app. Android rings through Firebase, iPhone through Apple; both play the
// bundled checklist_alarm.wav for checklist alarms, even with the app closed and the phone locked.
// An app build without the push plugin falls back to web push (lib/push.ts).

export const ALARM_CHANNEL_ID = 'checklist-alarms';
const GENERAL_CHANNEL_ID = 'general';
const TOKEN_KEY = 'tm-app-push-token';
const REGISTER_TIMEOUT_MS = 15_000;

export const appPushPlatform = (): AppPushPlatform | null => {
  try {
    if (!Capacitor.isNativePlatform() || !Capacitor.isPluginAvailable('PushNotifications')) return null;
    const platform = Capacitor.getPlatform();
    return platform === 'android' ? 'ANDROID' : platform === 'ios' ? 'IOS' : null;
  } catch {
    return null;
  }
};

const storedToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

const storeToken = (token: string | null) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    void 0;
  }
};

/** Android 8+ takes the sound from the channel, and a channel's sound can't change after it is made. */
const ensureChannels = async () => {
  if (Capacitor.getPlatform() !== 'android') return;
  await PushNotifications.createChannel({
    id: ALARM_CHANNEL_ID,
    name: 'Checklist alarms',
    description: 'Rings when a checklist is about to close or is due.',
    importance: 5,
    visibility: 1,
    sound: 'checklist_alarm.wav',
    vibration: true,
    lights: true,
  });
  await PushNotifications.createChannel({
    id: GENERAL_CHANNEL_ID,
    name: 'Updates',
    description: 'Tickets, delegations and other updates.',
    importance: 4,
    visibility: 0,
    vibration: true,
  });
};

/** Asks the phone for its push token; the answer comes back as an event, not from register(). */
const fetchToken = () =>
  new Promise<string>((resolve, reject) => {
    const timer = setTimeout(() => {
      void cleanup();
      reject(new Error('The phone did not hand over a push token.'));
    }, REGISTER_TIMEOUT_MS);
    const handles = Promise.all([
      PushNotifications.addListener('registration', (token: Token) => {
        void cleanup();
        resolve(token.value);
      }),
      PushNotifications.addListener('registrationError', (err) => {
        void cleanup();
        reject(new Error(err.error));
      }),
    ]);
    const cleanup = async () => {
      clearTimeout(timer);
      (await handles).forEach((h) => void h.remove());
    };
    void handles.then(() => PushNotifications.register()).catch((err: unknown) => {
      void cleanup();
      reject(err instanceof Error ? err : new Error(String(err)));
    });
  });

const registerWithServer = async (platform: AppPushPlatform) => {
  await ensureChannels();
  const token = await fetchToken();
  await notificationApi.pushRegisterApp({ platform, token });
  storeToken(token);
};

export type AppPushState = 'on' | 'off' | 'blocked';

export const appPushState = async (): Promise<AppPushState> => {
  const { receive } = await PushNotifications.checkPermissions();
  if (receive === 'denied') return 'blocked';
  return receive === 'granted' && storedToken() ? 'on' : 'off';
};

export const enableAppPush = async (platform: AppPushPlatform): Promise<'ok' | 'denied'> => {
  const current = await PushNotifications.checkPermissions();
  const { receive } = current.receive === 'granted' ? current : await PushNotifications.requestPermissions();
  if (receive !== 'granted') return 'denied';
  await registerWithServer(platform);
  return 'ok';
};

export const disableAppPush = async () => {
  const token = storedToken();
  storeToken(null);
  if (token) await notificationApi.pushRemoveApp(token).catch(() => undefined);
};

/** Called on sign-out while the session is still valid, so the next person on this phone doesn't get the alerts. */
export const forgetAppPush = () => {
  if (!appPushPlatform()) return;
  void disableAppPush();
};

/**
 * On every app start: refresh the token (phones rotate them) for whoever is signed in now, and open the page an alert
 * points to when it is tapped. Does nothing until the person has allowed alerts once.
 */
export const startAppPush = (navigate: (url: string) => void): (() => void) => {
  const platform = appPushPlatform();
  if (!platform) return () => undefined;
  let stopped = false;
  void (async () => {
    try {
      const { receive } = await PushNotifications.checkPermissions();
      if (!stopped && receive === 'granted') await registerWithServer(platform);
    } catch {
      void 0;
    }
  })();
  const tapped = PushNotifications.addListener('pushNotificationActionPerformed', ({ notification }) => {
    const url = (notification.data as { url?: unknown } | undefined)?.url;
    if (typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')) navigate(url);
  });
  return () => {
    stopped = true;
    void tapped.then((h) => h.remove());
  };
};
