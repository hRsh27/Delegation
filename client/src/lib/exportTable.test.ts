import { describe, expect, it } from 'vitest';
import { csvCell } from './exportTable';

describe('csvCell', () => {
  it.each(['=HYPERLINK("http://x","click")', '+1+1', '-2+3', '@SUM(A1)', '\tcmd'])('opens %s as plain text, not a formula', (text) => {
    expect(csvCell(text).replace(/^"|"$/g, '').startsWith("'")).toBe(true);
  });

  it('leaves numbers alone, negative ones and numeric text included', () => {
    expect(csvCell(-5)).toBe('-5');
    expect(csvCell(42)).toBe('42');
    expect(csvCell('-12%')).toBe('-12%');
    expect(csvCell('+3.5')).toBe('+3.5');
  });

  it('leaves ordinary text alone and still quotes commas', () => {
    expect(csvCell('Shutter Opening')).toBe('Shutter Opening');
    expect(csvCell('MG Road, Pune')).toBe('"MG Road, Pune"');
    expect(csvCell(null)).toBe('');
  });
});
