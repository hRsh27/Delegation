import { describe, expect, it } from 'vitest';
import { boxScore } from './streakDay';

describe('boxScore', () => {
  it('rounds to a whole number', () => {
    expect(boxScore(45.7, 90)).toBe(46);
    expect(boxScore(92.4, 90)).toBe(92);
    expect(boxScore(0, 90)).toBe(0);
  });

  it('never rounds a missed day up to its goal', () => {
    expect(boxScore(89.6, 90)).toBe(89);
    expect(boxScore(99.9, 100)).toBe(99);
  });
});
