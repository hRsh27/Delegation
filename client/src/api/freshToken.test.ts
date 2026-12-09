import { afterEach, describe, expect, it, vi } from 'vitest';

// Tests run in Node: give tokenStore the bits of the browser it touches at import time.
vi.hoisted(() => {
  const store = new Map<string, string>();
  Object.assign(globalThis, {
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) },
    window: { addEventListener: () => {} },
  });
});

import { tokenStore } from '../lib/tokenStore';
import { freshToken } from './http';

const encode = (obj: object) => btoa(JSON.stringify(obj)).replace(/=+$/, '');
const jwt = (expSeconds: number) => `${encode({ alg: 'HS256' })}.${encode({ sub: 'u1', exp: expSeconds })}.sig`;
const inSeconds = (s: number) => Math.floor(Date.now() / 1000) + s;

afterEach(() => {
  vi.unstubAllGlobals();
  tokenStore.set(null);
});

describe('freshToken', () => {
  it('keeps a token with plenty of time left', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const token = jwt(inSeconds(600));
    tokenStore.set(token);
    expect(await freshToken()).toBe(token);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('renews a token that expires within a minute, before any request', async () => {
    const renewed = jwt(inSeconds(900));
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ accessToken: renewed }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);
    tokenStore.set(jwt(inSeconds(30)));
    expect(await freshToken()).toBe(renewed);
    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/auth/refresh'), expect.objectContaining({ method: 'POST' }));
    expect(tokenStore.get()).toBe(renewed);
  });

  it('falls back to the old token when renewal is refused, leaving the 401 path to sign out', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    const stale = jwt(inSeconds(10));
    tokenStore.set(stale);
    expect(await freshToken()).toBe(stale);
  });
});
