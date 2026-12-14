import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ pushSubscribe: vi.fn(), pushUnsubscribe: vi.fn() }));
vi.mock('../api/notifications', () => ({ notificationApi: api }));

const store = new Map<string, string>();
const subscription = { endpoint: 'https://push.example/abc', toJSON: () => ({ endpoint: 'https://push.example/abc' }) };

beforeEach(() => {
  store.clear();
  api.pushSubscribe.mockReset().mockResolvedValue({ success: true });
  api.pushUnsubscribe.mockReset().mockResolvedValue({ success: true });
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
