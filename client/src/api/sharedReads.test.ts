import { afterEach, describe, expect, it, vi } from 'vitest';

// Tests run in Node: give tokenStore the bits of the browser it touches at import time.
vi.hoisted(() => {
  Object.assign(globalThis, {
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    window: { addEventListener: () => {} },
  });
});

import { apiFetch } from './http';

const reply = (data: string) => new Response(JSON.stringify({ data }), { status: 200 });

describe('two reads of the same thing', () => {
  afterEach(() => { vi.unstubAllGlobals(); });

  it('share one request, unless something was saved in between', async () => {
    const answers: ((r: Response) => void)[] = [];
    const fetchMock = vi.fn((_url: string, init?: RequestInit) =>
      init?.method === 'PATCH' ? Promise.resolve(reply('saved')) : new Promise<Response>((resolve) => { answers.push(resolve); }));
    vi.stubGlobal('fetch', fetchMock);

    const first = apiFetch('/tasks');
    const twin = apiFetch('/tasks');
    await vi.waitFor(() => expect(answers).toHaveLength(1));
    await apiFetch('/tasks/1', { method: 'PATCH', body: '{}' });
    const after = apiFetch('/tasks');
    await vi.waitFor(() => expect(answers).toHaveLength(2));

    answers[0]!(reply('old'));
    answers[1]!(reply('new'));
    expect(await Promise.all([first, twin, after])).toEqual([{ data: 'old' }, { data: 'old' }, { data: 'new' }]);
  });
});
