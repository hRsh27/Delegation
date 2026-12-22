import { describe, expect, it } from 'vitest';
import { formatPctFixed, pctDigits } from './percent';

describe('scores with at most one decimal', () => {
  it('shows one decimal, and none for a whole number', () => {
    expect(formatPctFixed(80)).toBe('80%');
    expect(formatPctFixed(82.5)).toBe('82.5%');
    expect(formatPctFixed(100)).toBe('100%');
    expect(pctDigits(79.96)).toBe('80');
  });

  it('keeps the edges honest and the fallback for no data', () => {
    expect(formatPctFixed(99.97)).toBe('99.9%');
    expect(formatPctFixed(0.04)).toBe('0.1%');
    expect(formatPctFixed(null)).toBe('-');
    expect(pctDigits(undefined)).toBeNull();
  });
});
