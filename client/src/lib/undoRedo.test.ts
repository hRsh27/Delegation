import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearUndo, holdUndoFor, nextRedo, nextUndo, pushUndo, redoLast, subscribeUndo, undoEntry, undoLast } from './undoRedo';

vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

const failure = (message: string, status: number) => Object.assign(new Error(message), { status });

const log: string[] = [];
const change = (label: string, scope?: string, undo: () => Promise<unknown> = async () => { log.push(`undo ${label}`); }) =>
  pushUndo({ label, scope, undo, redo: async () => { log.push(`redo ${label}`); } });

beforeEach(() => {
  clearUndo();
  log.length = 0;
});

describe('undo and redo', () => {
  it('steps back and forward in order', async () => {
    change('a');
    change('b');
    await undoLast();
    await undoLast();
    await redoLast();
    expect(log).toEqual(['undo b', 'undo a', 'redo a']);
    expect(nextUndo()?.label).toBe('a');
    expect(nextRedo()?.label).toBe('b');
  });

  it('gives every quick tap its own step', async () => {
    ['a', 'b', 'c'].forEach((l) => change(l));
    await Promise.all([undoLast(), undoLast(), undoLast(), undoLast()]);
    expect(log).toEqual(['undo c', 'undo b', 'undo a']);
    expect(nextUndo()).toBeNull();
  });

  it('keeps one page to its own changes', async () => {
    change('mine', 'run-1');
    change('other', 'run-2');
    await undoLast('run-1');
    expect(log).toEqual(['undo mine']);
    expect(nextUndo('run-1')).toBeNull();
    clearUndo('run-1');
    expect(nextRedo('run-1')).toBeNull();
    expect(nextUndo('run-2')?.label).toBe('other');
  });

  it('forgets what was undone once something new is changed', async () => {
    change('a');
    await undoLast();
    change('b');
    expect(nextRedo()).toBeNull();
  });

  it('waits for an answer still being saved and takes that one back', async () => {
    change('first');
    const save = new Promise((done) => { setTimeout(done, 10); });
    void save.then(() => change('second'));
    holdUndoFor(save);
    await undoLast();
    expect(log).toEqual(['undo second']);
  });

  it('keeps the step when the network fails, and drops it when the server refuses', async () => {
    change('offline', undefined, () => Promise.reject(failure('No network', 0)));
    await undoLast();
    expect(nextUndo()?.label).toBe('offline');
    expect(nextRedo()).toBeNull();
    clearUndo();
    change('closed', undefined, () => Promise.reject(failure('Already submitted', 403)));
    await undoLast();
    expect(nextUndo()).toBeNull();
    expect(nextRedo()).toBeNull();
  });

  it('undoes one chosen change once, and tells listeners', async () => {
    const listener = vi.fn();
    const stop = subscribeUndo(listener);
    const a = change('a');
    change('b');
    await undoEntry(a);
    await undoEntry(a);
    stop();
    expect(log).toEqual(['undo a']);
    expect(nextUndo()?.label).toBe('b');
    expect(listener).toHaveBeenCalledTimes(3);
  });
});
