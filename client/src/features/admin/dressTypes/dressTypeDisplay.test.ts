import { describe, expect, it } from 'vitest';
import type { DressTypeOverview } from '../../../api/dressTypes';
import { otherListsByPerson } from './dressTypeDisplay';

const list = (name: string, auditId: string, ...people: string[]): DressTypeOverview => ({
  id: `audit:${name}`, name, gender: null, isActive: true, peopleCount: people.length, auditQuestionCount: 1, source: 'AUDIT', items: ['Badge'], storeIds: ['s1'],
  people: people.map((id) => ({ id, name: id, gender: null, occupation: null, store: null })), audits: [{ id: auditId, name: auditId, isActive: true }],
});

describe('otherListsByPerson', () => {
  it('names the other lists of the same audit, and no list of another audit', () => {
    const saree = list('Saree Girls', 'a1', 'neha');
    const types = [saree, list('Coat Suit Girls', 'a1', 'asha', 'mina'), list('GRE', 'a1', 'asha'), list('Grooming', 'a2', 'ravi')];
    expect([...otherListsByPerson(saree, types)]).toEqual([['asha', 'Coat Suit Girls, GRE'], ['mina', 'Coat Suit Girls']]);
  });
});
