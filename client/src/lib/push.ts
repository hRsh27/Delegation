import { notificationApi } from '../api/notifications';

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

// The endpoint this browser last linked on the server, kept so sign-out can unlink it before the session ends.
const ENDPOINT_KEY = 'tm-web-push-endpoint';

const rememberEndpoint = (endpoint: string | null) => {
  try {
    if (endpoint) localStorage.setItem(ENDPOINT_KEY, endpoint);
    else localStorage.removeItem(ENDPOINT_KEY);
  } catch {
    void 0;
  }
};

const rememberedEndpoint = () => {
  try {
    return localStorage.getItem(ENDPOINT_KEY);
  } catch {
    return null;
  }
};

const toKey = (base64: string) => {
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(padded.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

type ServerKey = ReturnType<typeof toKey>;

// A VAPID public key is always an uncompressed P-256 point: exactly 65 bytes, starting with 0x04. Anything else
// (a truncated/misquoted .env value, a key copied with extra characters) is what makes the browser's own push
// service reject subscribe() with its own confusing text ("Registration failed - could not retrieve the public
// key") — catching the bad length here first gives a message that actually points at the real cause.
const parsePublicKey = (base64: string): ServerKey | null => {
  try {
    const key = toKey(base64);
    return key.length === 65 && key[0] === 4 ? key : null;
  } catch {
    return null;
  }
};

const currentSubscription = async () => {
  const registration = await navigator.serviceWorker.getRegistration();
  return registration ? registration.pushManager.getSubscription() : null;
};

export const isPushOnThisDevice = async () => {
  if (!pushSupported() || Notification.permission !== 'granted') return false;
  return !!(await currentSubscription());
};

export type EnablePushResult = 'ok' | 'denied' | 'unsupported' | 'not-configured' | 'no-worker' | 'subscribe-failed' | 'bad-key';

const madeWithKey = (subscription: PushSubscription, key: ServerKey) => {
  const used = subscription.options?.applicationServerKey;
  if (!used) return true;
  const bytes = new Uint8Array(used);
  return bytes.length === key.length && bytes.every((b, i) => b === key[i]);
};

/** A subscription made with the server's old key never receives anything, so it is swapped for one made with the current key. */
const subscriptionFor = async (registration: ServiceWorkerRegistration, key: ServerKey) => {
  const existing = await registration.pushManager.getSubscription();
  if (existing && madeWithKey(existing, key)) return existing;
  if (existing) {
    await notificationApi.pushUnsubscribe(existing.endpoint).catch(() => undefined);
    await existing.unsubscribe().catch(() => false);
  }
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
};

const link = async (subscription: PushSubscription) => {
  await notificationApi.pushSubscribe(subscription.toJSON());
  rememberEndpoint(subscription.endpoint);
};

export const enablePush = async (publicKey: string | null): Promise<EnablePushResult> => {
  if (!pushSupported()) return 'unsupported';
  if (!publicKey) return 'not-configured';
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration) return 'no-worker';
  const permission = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (permission !== 'granted') return 'denied';
  const key = parsePublicKey(publicKey);
  if (!key) return 'bad-key';
  let subscription: PushSubscription;
  try {
    subscription = await subscriptionFor(registration, key);
  } catch {
    // The browser or the push service (not our server) refused the raw request — surface one plain, actionable message
    // instead of letting its own technical error text (e.g. "could not retrieve the public key") reach the user.
    return 'subscribe-failed';
  }
  await link(subscription);
  return 'ok';
};

/**
 * On every start: link this browser's alerts to whoever is signed in now. Chrome keeps one subscription per site,
 * so without this a phone keeps ringing for the first person who turned alerts on there, and the next person's
 * screen still says alerts are on while their alerts go nowhere. Also renews a subscription made with the server's
 * old key. Does nothing until alerts were allowed once.
 */
export const syncWebPush = async () => {
  if (!pushSupported() || Notification.permission !== 'granted') return;
  const registration = await navigator.serviceWorker.getRegistration();
  if (!registration || !(await registration.pushManager.getSubscription())) return;
  const key = parsePublicKey((await notificationApi.pushStatus()).data.publicKey ?? '');
  if (!key) return;
  await link(await subscriptionFor(registration, key));
};

/** Called on sign-out while the session is still valid, so the next person on this browser doesn't get these alerts. */
export const forgetWebPush = () => {
  const endpoint = rememberedEndpoint();
  rememberEndpoint(null);
  if (endpoint) void notificationApi.pushUnsubscribe(endpoint).catch(() => undefined);
};

export const disablePush = async () => {
  const subscription = await currentSubscription();
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  rememberEndpoint(null);
  await subscription.unsubscribe().catch(() => false);
  await notificationApi.pushUnsubscribe(endpoint).catch(() => undefined);
};

export const setAppBadge = (count: number) => {
  const nav = navigator as Navigator & { setAppBadge?: (n?: number) => Promise<void>; clearAppBadge?: () => Promise<void> };
  if (count > 0) void nav.setAppBadge?.(count).catch(() => undefined);
  else void nav.clearAppBadge?.().catch(() => undefined);
};
