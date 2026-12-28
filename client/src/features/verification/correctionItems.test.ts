import { describe, expect, it } from 'vitest';
import { peopleNote, peopleToFix, type CorrectionPerson } from './correctionItems';

const person = (id: string, missing: string[] = []): CorrectionPerson => ({ id, name: `${id} Test`, missing });

describe('peopleToFix', () => {
  const people = [person('Asha'), person('Lata', ['Tie']), person('Neha')];

  it('starts with whoever has something missing', () => {
    expect(peopleToFix(people, undefined).map((p) => p.id)).toEqual(['Lata']);
  });

  it('starts with everyone when nobody has', () => {
    expect(peopleToFix([person('Asha'), person('Neha')], undefined)).toHaveLength(2);
  });

  it('keeps the reviewer\'s own choice, an empty one too', () => {
    expect(peopleToFix(people, ['Neha']).map((p) => p.id)).toEqual(['Neha']);
    expect(peopleToFix(people, [])).toEqual([]);
  });
});

describe('peopleNote', () => {
  it('names each person with what they were missing', () => {
    expect(peopleNote([person('Lata', ['Tie', 'Coat']), person('Neha')], 5)).toBe('Lata Test (missing Tie, Coat); Neha Test');
  });

  it('stays short for a whole list and for a long one', () => {
    const many = Array.from({ length: 30 }, (_, i) => person(`Person${i}`));
    expect(peopleNote(many, 30)).toBe('Everyone');
    expect(peopleNote(many, 31)).toBe('30 people');
    expect(peopleNote([], 5)).toBe('');
  });
});
