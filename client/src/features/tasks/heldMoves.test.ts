import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../../api/task';
import { HOLD_MS, flushMove, holdMove, undoMove } from './heldMoves';

const page = Object.assign(new EventTarget(), { visibilityState: 'visible' });

describe('a status change that can be undone', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.stubGlobal('document', page); page.visibilityState = 'visible'; });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  const hold = (send = vi.fn(() => Promise.resolve())) => { holdMove('t', 'in_progress' satisfies Task['status'], send); return send; };

  it('is sent once, only after the wait', async () => {
    const send = hold();
    await vi.advanceTimersByTimeAsync(HOLD_MS - 1);
    expect(send).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('is never sent once undone', async () => {
    const send = hold();
    undoMove('t');
    await vi.advanceTimersByTimeAsync(HOLD_MS * 2);
    expect(send).not.toHaveBeenCalled();
  });

  it('goes out first, and once, when another change follows it', async () => {
    const send = hold();
    expect(await flushMove('t')).toBe(true);
    await vi.advanceTimersByTimeAsync(HOLD_MS);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('says so when it could not be saved', async () => {
    hold(vi.fn(() => Promise.reject(new Error('offline'))));
    expect(await flushMove('t')).toBe(false);
    expect(await flushMove('t')).toBe(true);
  });

  it('is sent straight away when the app goes to the background', async () => {
    const send = hold();
    page.visibilityState = 'hidden';
    page.dispatchEvent(new Event('visibilitychange'));
    expect(send).toHaveBeenCalledTimes(1);
    await flushMove('t');
  });
});
