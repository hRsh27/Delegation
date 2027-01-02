import { describe, expect, it } from 'vitest';
import { backMemory } from './backMemory';

describe('backMemory', () => {
  it('tells an empty value from nothing kept', () => {
    expect(backMemory.has('a|ring')).toBe(false);
    backMemory.set('a|ring', null);
    expect(backMemory.has('a|ring')).toBe(true);
    expect(backMemory.get('a|ring')).toBeNull();
  });

  it('forgets the oldest first, and one that is set again is not old', () => {
    backMemory.set('first', 1);
    backMemory.set('second', 2);
    for (let i = 0; i < 198; i++) backMemory.set(`more-${i}`, i);
    backMemory.set('first', 1);
    backMemory.set('one-more', 0);
    expect(backMemory.has('second')).toBe(false);
    expect(backMemory.get('first')).toBe(1);
  });
});
