import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ pushSubscribe: vi.fn(), pushUnsubscribe: vi.fn(), pushStatus: vi.fn() }));
vi.mock('../api/notifications', () => ({ notificationApi: api }));

// base64url-encodes raw bytes without Node's Buffer, which this browser-targeted project has no types for.
const toBase64Url = (bytes: number[]): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

// A real VAPID public key: 65 bytes, uncompressed P-256 point, starting 0x04.
const KEY_BYTES = [4, ...Array<number>(64).fill(7)];
const VALID_KEY = toBase64Url(KEY_BYTES);
const OLD_KEY_BYTES = [4, ...Array<number>(64).fill(9)];

const store = new Map<string, string>();
const subscription = { endpoint: 'https://push.example/abc', toJSON: () => ({ endpoint: 'https://push.example/abc' }) };

beforeEach(() => {
  store.clear();
  api.pushSubscribe.mockReset().mockResolvedValue({ success: true });
  api.pushUnsubscribe.mockReset().mockResolvedValue({ success: true });
  api.pushStatus.mockReset().mockResolvedValue({ success: true, data: { configured: true, publicKey: VALID_KEY, devices: 1 } });
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  });
  vi.stubGlobal('Notification', { permission: 'granted' });
  vi.stubGlobal('PushManager', function PushManager() {});
  vi.stubGlobal('window', { PushManager: globalThis.PushManager, Notification: globalThis.Notification });
  vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => subscription } }) } });
});

afterEach(() => vi.unstubAllGlobals());

describe('web alerts follow whoever is signed in', () => {
  it('links this browser to the current person on start', async () => {
    const { syncWebPush } = await import('./push');
    await syncWebPush();
    expect(api.pushSubscribe).toHaveBeenCalledWith({ endpoint: 'https://push.example/abc' });
  });

  it('unlinks on sign-out straight away, while the session is still valid', async () => {
    const { syncWebPush, forgetWebPush } = await import('./push');
    await syncWebPush();
    forgetWebPush();
    expect(api.pushUnsubscribe).toHaveBeenCalledWith('https://push.example/abc');
    forgetWebPush();
    expect(api.pushUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it('does nothing before alerts were allowed', async () => {
    vi.stubGlobal('Notification', { permission: 'default' });
    vi.stubGlobal('window', { PushManager: globalThis.PushManager, Notification: globalThis.Notification });
    const { syncWebPush } = await import('./push');
    await syncWebPush();
    expect(api.pushSubscribe).not.toHaveBeenCalled();
  });
});


describe('turning alerts on for the first time (no subscription yet)', () => {
  const subscribe = vi.fn();

  const stubNoSubscription = () => {
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => null, subscribe } }) } });
  };

  beforeEach(() => subscribe.mockReset());

  it('subscribes and links the browser once a valid key is given', async () => {
    subscribe.mockResolvedValue(subscription);
    stubNoSubscription();
    const { enablePush } = await import('./push');
    expect(await enablePush(VALID_KEY)).toBe('ok');
    expect(subscribe).toHaveBeenCalledTimes(1);
    const key = subscribe.mock.calls[0]![0].applicationServerKey as Uint8Array;
    expect(key).toHaveLength(65);
    expect(key[0]).toBe(4);
    expect(api.pushSubscribe).toHaveBeenCalledWith({ endpoint: 'https://push.example/abc' });
  });

  it('rejects a key of the wrong length before ever asking the browser to subscribe', async () => {
    stubNoSubscription();
    const { enablePush } = await import('./push');
    const tooShort = toBase64Url([4, 1, 2, 3]);
    expect(await enablePush(tooShort)).toBe('bad-key');
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('maps a browser/push-service subscribe failure to one plain result, not its own raw error text', async () => {
    // A plain throwing function here, not vi.fn(): a mocked rejection on this path confuses Vitest's own
    // unhandled-rejection tracking into failing the test even though enablePush catches it correctly.
    const rejecting = async () => { throw new Error('Registration failed - could not retrieve the public key'); };
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => null, subscribe: rejecting } }) } });
    const { enablePush } = await import('./push');
    expect(await enablePush(VALID_KEY)).toBe('subscribe-failed');
  });
});

describe('a subscription made with the server\'s old key', () => {
  const fresh = { endpoint: 'https://push.example/new', toJSON: () => ({ endpoint: 'https://push.example/new' }) };
  const subscribe = vi.fn();
  const unsubscribe = vi.fn();

  const stubExisting = (keyBytes: number[]) => {
    const existing = { ...subscription, options: { applicationServerKey: new Uint8Array(keyBytes).buffer }, unsubscribe };
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: async () => ({ pushManager: { getSubscription: async () => existing, subscribe } }) } });
  };

  beforeEach(() => {
    subscribe.mockReset().mockResolvedValue(fresh);
    unsubscribe.mockReset().mockResolvedValue(true);
  });

  it('is swapped for a new one on start', async () => {
    stubExisting(OLD_KEY_BYTES);
    const { syncWebPush } = await import('./push');
    await syncWebPush();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(api.pushUnsubscribe).toHaveBeenCalledWith('https://push.example/abc');
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(api.pushSubscribe).toHaveBeenCalledWith({ endpoint: 'https://push.example/new' });
  });

  it('is swapped when alerts are turned on', async () => {
    stubExisting(OLD_KEY_BYTES);
    const { enablePush } = await import('./push');
    expect(await enablePush(VALID_KEY)).toBe('ok');
    expect(subscribe).toHaveBeenCalledTimes(1);
    expect(api.pushSubscribe).toHaveBeenCalledWith({ endpoint: 'https://push.example/new' });
  });

  it('is kept when it already uses the current key', async () => {
    stubExisting(KEY_BYTES);
    const { syncWebPush } = await import('./push');
    await syncWebPush();
    expect(unsubscribe).not.toHaveBeenCalled();
    expect(subscribe).not.toHaveBeenCalled();
    expect(api.pushSubscribe).toHaveBeenCalledWith({ endpoint: 'https://push.example/abc' });
  });
});
