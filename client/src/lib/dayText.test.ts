import { describe, expect, it } from 'vitest';
import { clockText, dayFromKey, dayRangeText, keyFromDay, momentText } from './dayText';

describe('dayRangeText', () => {
  it('names the month once when both days share it', () => {
    expect(dayRangeText('2027-01-04', '2027-01-06')).toBe('Mon 4 to Wed 6 Jan');
    expect(dayRangeText('2027-01-30', '2027-02-02')).toBe('Sat 30 Jan to Tue 2 Feb');
    expect(dayRangeText('2027-01-04', '2027-01-04')).toBe('Mon 4 Jan');
  });
});

describe('momentText', () => {
  it('says Today for the same day only', () => {
    const now = new Date(2027, 0, 1, 12).getTime();
    expect(momentText(new Date(2027, 0, 1, 16, 5), now)).toBe('Today, 4:05 pm');
    expect(momentText(new Date(2026, 11, 30, 0, 40), now)).toBe('Wed 30 Dec, 12:40 am');
  });
});

it('keeps the day when a key is read and written back', () => {
  expect(keyFromDay(dayFromKey('2027-03-09'))).toBe('2027-03-09');
  expect(clockText(new Date(2027, 0, 1, 12, 0))).toBe('12:00 pm');
});
