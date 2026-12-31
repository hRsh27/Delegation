import { describe, expect, it } from 'vitest';
import type { ActivityEvent } from '../../api/activity';
import { phoneSentence } from './phoneSentence';

const say = (event: Partial<ActivityEvent>) => phoneSentence({ id: '1', at: '2026-12-31T09:00:00Z', actor: null, ...event } as ActivityEvent, 'ticket');

describe('phoneSentence', () => {
  it('says what happened in plain words', () => {
    expect(say({ kind: 'created' })).toBe('raised this ticket');
    expect(say({ kind: 'priority_changed', from: 'MEDIUM', to: 'HIGH' })).toBe('changed the priority from Medium to High');
    expect(say({ kind: 'status', from: 'OPEN', to: 'IN_PROGRESS' })).toBe('started work');
    expect(say({ kind: 'status', from: 'On Hold', to: 'In Progress' })).toBe('resumed work');
    expect(say({ kind: 'status', to: 'PENDING_APPROVAL' })).toBe('marked it completed');
    expect(say({ kind: 'reassigned', to: 'Sameer' })).toBe('gave it to Sameer');
  });
});
