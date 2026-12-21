import { describe, expect, it } from 'vitest';
import { lowFill } from './fillCount';

describe('lowFill', () => {
  it('flags a figure built on less than half the checklists', () => {
    expect(lowFill(1, 17)).toBe(true);
  });

  it('leaves it alone at half or more', () => {
    expect(lowFill(9, 18)).toBe(false);
    expect(lowFill(17, 17)).toBe(false);
  });

  it('says nothing when the counts are missing or nothing was due', () => {
    expect(lowFill(undefined, 10)).toBe(false);
    expect(lowFill(0, 0)).toBe(false);
  });
});
