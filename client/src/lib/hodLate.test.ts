import { describe, expect, it } from 'vitest';
import { countHodLate, hodWaitOf } from './hodLate';

const DAY = 86_400_000;
const waited = (days: number) => hodWaitOf(0, days * DAY);

describe('hodWaitOf', () => {
  it('says nothing until more than 8 days have passed', () => {
    expect(waited(3)).toBeNull();
    expect(waited(8)).toBeNull();
    expect(waited(8.1)).toEqual({ days: 8, veryLate: false });
  });

  it('gets stronger after more than 10 days', () => {
    expect(waited(10)).toEqual({ days: 10, veryLate: false });
    expect(waited(10.1)).toEqual({ days: 10, veryLate: true });
    expect(waited(45)).toEqual({ days: 45, veryLate: true });
  });
});

describe('countHodLate', () => {
  it('counts everything late, and the very late ones among them', () => {
    expect(countHodLate([waited(1), waited(9), waited(12), null])).toEqual({ late: 2, veryLate: 1 });
  });
});
