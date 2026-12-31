import { describe, expect, it } from 'vitest';
import { inChosenOrder, movedTo } from './savedOrder';

type Card = 'stats' | 'streak' | 'myTeam' | 'teamWeek';

const ALL: Card[] = ['stats', 'streak', 'myTeam', 'teamWeek'];

describe('order of cards someone can move', () => {
  it('keeps the usual order until something is moved', () => {
    expect(inChosenOrder(ALL, [])).toEqual(ALL);
  });

  it('drops a section on the place of another, in both directions', () => {
    expect(movedTo(ALL, 'stats', 'myTeam')).toEqual(['streak', 'myTeam', 'stats', 'teamWeek']);
    expect(movedTo(ALL, 'teamWeek', 'stats')).toEqual(['teamWeek', 'stats', 'streak', 'myTeam']);
  });

  it('leaves out sections the person can no longer see', () => {
    expect(inChosenOrder<Card>(['stats', 'streak'], ['teamWeek', 'streak', 'stats'])).toEqual(['streak', 'stats']);
  });

  it('puts a section that is new to the person after the one it usually follows', () => {
    expect(inChosenOrder(ALL, ['streak', 'stats'])).toEqual(['streak', 'myTeam', 'teamWeek', 'stats']);
  });
});
