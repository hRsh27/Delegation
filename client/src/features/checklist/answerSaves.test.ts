import { describe, expect, it } from 'vitest';
import { hasNewerSave, saveInOrder, undoAnswer } from './answerSaves';

const later = () => {
  let resolve!: (value: string) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<string>((res, rej) => { resolve = res; reject = rej; });
  return { promise, resolve, reject };
};
const tick = () => new Promise<void>((done) => { setTimeout(done, 0); });

describe('saveInOrder', () => {
  it('sends the next answer to a question only when the one before it is in', async () => {
    const yes = later();
    const sent: string[] = [];
    void saveInOrder('q1', () => { sent.push('yes'); return yes.promise; });
    const no = saveInOrder('q1', () => { sent.push('no'); return Promise.resolve('no'); });
    await tick();
    expect(sent).toEqual(['yes']);
    yes.resolve('yes');
    await expect(no).resolves.toBe('no');
    expect(sent).toEqual(['yes', 'no']);
  });

  it('does not hold up other questions', () => {
    const slow = later();
    const sent: string[] = [];
    void saveInOrder('q2', () => slow.promise);
    void saveInOrder('q3', () => { sent.push('q3'); return Promise.resolve('ok'); });
    expect(sent).toEqual(['q3']);
    slow.resolve('ok');
  });

  it('still sends the later answer when the earlier one fails, and says so', async () => {
    const first = later();
    const failed = saveInOrder('q4', () => first.promise).catch(() => hasNewerSave('q4'));
    const second = saveInOrder('q4', () => Promise.resolve('no'));
    first.reject(new Error('offline'));
    await expect(failed).resolves.toBe(true);
    await expect(second).resolves.toBe('no');
    await tick();
    expect(hasNewerSave('q4')).toBe(false);
  });
});

describe('undoAnswer', () => {
  it('puts back one answer and leaves the rest alone', () => {
    const before = { id: 'a', isDone: false, booleanAnswer: null as string | null, images: [] as string[] };
    const now = [
      { ...before, isDone: true, booleanAnswer: 'YES', images: ['photo'] },
      { id: 'b', isDone: true, booleanAnswer: 'NO' as string | null, images: [] as string[] },
    ];
    expect(undoAnswer(now, before, ['isDone', 'booleanAnswer'])).toEqual([
      { id: 'a', isDone: false, booleanAnswer: null, images: ['photo'] },
      now[1],
    ]);
  });
});
