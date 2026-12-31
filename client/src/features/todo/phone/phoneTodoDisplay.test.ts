import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nearDueText, phoneTodoDue } from './phoneTodoDisplay';
import type { Todo } from '../../../api/todos';

const NOW = new Date(2026, 11, 31, 9, 41);
const todo = (due: Date | null, completed = false): Todo => ({
  id: 't', text: 'Order bags', completed, dueDate: due?.toISOString() ?? null, priority: 'medium', createdAt: NOW.toISOString(), tags: [],
});

describe('phone to-do dates', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(NOW); });
  afterEach(() => { vi.useRealTimers(); });

  it('says how late an open to-do is', () => {
    expect(phoneTodoDue(todo(new Date(2026, 11, 30, 8, 0)), NOW, true)).toEqual({ text: '1 day late', late: true });
    expect(phoneTodoDue(todo(new Date(2026, 11, 31, 8, 0)), NOW, true)).toEqual({ text: '1 hour late', late: true });
  });

  it('leaves out the day only when the heading says it', () => {
    const today = todo(new Date(2026, 11, 31, 13, 0));
    expect(phoneTodoDue(today, NOW, true)?.text).toBe('1:00 PM');
    expect(phoneTodoDue(today, NOW, false)?.text).toBe('Today, 1:00 PM');
    expect(phoneTodoDue(todo(new Date(2027, 0, 4, 11, 0)), NOW, true)?.text).toBe('Mon 4 Jan, 11:00 AM');
  });

  it('says nothing for a finished to-do or one without a date', () => {
    expect(phoneTodoDue(todo(null), NOW, true)).toBeNull();
    expect(phoneTodoDue(todo(new Date(2026, 11, 30), true), NOW, true)).toBeNull();
  });

  it('names a near day and leaves the rest to the date', () => {
    expect(nearDueText(new Date(2026, 11, 30, 18, 0), NOW)).toBe('Yesterday, 6:00 PM');
    expect(nearDueText(new Date(2027, 0, 8, 10, 0), NOW)).toBeUndefined();
  });
});
