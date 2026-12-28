import { describe, expect, it } from 'vitest';
import { heldQuarter, uprightTurn } from './phoneTilt';

describe('heldQuarter', () => {
  it('reads each way of holding the phone', () => {
    expect(heldQuarter({ x: 0.3, y: 9.6 }, null)).toBe(0);
    expect(heldQuarter({ x: 9.6, y: 0.3 }, null)).toBe(1);
    expect(heldQuarter({ x: 0.3, y: -9.6 }, null)).toBe(2);
    expect(heldQuarter({ x: -9.6, y: 0.3 }, null)).toBe(3);
  });

  it('keeps the last way while flat, halfway or without a reading', () => {
    expect(heldQuarter({ x: 0.5, y: 0.8 }, 1)).toBe(1);
    expect(heldQuarter({ x: 6.5, y: 6.8 }, 0)).toBe(0);
    expect(heldQuarter({ x: null, y: null }, 3)).toBe(3);
    expect(heldQuarter({ x: 0.5, y: 0.8 }, null)).toBeNull();
  });
});

describe('uprightTurn', () => {
  it('turns nothing when the screen followed the phone, or the phone is upright', () => {
    expect(uprightTurn(0, 0, false)).toBe(0);
    expect(uprightTurn(1, 90, false)).toBe(0);
    expect(uprightTurn(3, 270, true)).toBe(0);
    expect(uprightTurn(null, 0, false)).toBe(0);
  });

  it('stands a sideways shot up when the screen stayed upright', () => {
    expect(uprightTurn(1, 0, false)).toBe(3);
    expect(uprightTurn(3, 0, false)).toBe(1);
    expect(uprightTurn(2, 0, false)).toBe(2);
  });

  it('turns the front camera the other way', () => {
    expect(uprightTurn(1, 0, true)).toBe(1);
    expect(uprightTurn(3, 0, true)).toBe(3);
  });
});
