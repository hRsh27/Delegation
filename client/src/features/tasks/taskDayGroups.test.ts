import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Task } from '../../api/task';
import { groupTasksByDay } from './taskDayGroups';

const task = (id: string, createdAt: Date, dueDate: Date | null = null) =>
  ({ id, createdAt: createdAt.toISOString(), dueDate: dueDate?.toISOString() ?? null }) as Task;
const on = (day: number, hour = 12, month = 0, year = 2027) => new Date(year, month, day, hour);
const outline = (tasks: Task[], sort: 'createdAt' | 'dueDate') =>
  groupTasksByDay(tasks, sort)?.map(({ label, date, tasks: rows }) => [label, date, rows.map((t) => t.id).join('')]);

beforeEach(() => vi.useFakeTimers({ now: on(5, 15) }));
afterEach(() => vi.useRealTimers());

describe('delegations by day', () => {
  it('puts the same day together and keeps the order', () => {
    const list = [task('a', on(5, 14)), task('b', on(5, 0)), task('c', on(4, 23)), task('d', on(2)), task('e', on(30, 12, 11, 2026))];
    expect(outline(list, 'createdAt')).toEqual([
      ['Created today', 'Tue 5 Jan', 'ab'],
      ['Created yesterday', 'Mon 4 Jan', 'c'],
      ['Created Sat 2 Jan', undefined, 'd'],
      ['Created Wed 30 Dec 2026', undefined, 'e'],
    ]);
  });

  it('follows the due day when that is the order, with undated work in a group of its own', () => {
    const list = [task('a', on(1), on(5)), task('b', on(1), on(6)), task('c', on(1))];
    expect(outline(list, 'dueDate')).toEqual([
      ['Due today', 'Tue 5 Jan', 'a'],
      ['Due tomorrow', 'Wed 6 Jan', 'b'],
      ['No due date', undefined, 'c'],
    ]);
  });

  it('leaves other orders as one list', () => {
    expect(groupTasksByDay([task('a', on(5))], 'priority')).toBeNull();
    expect(groupTasksByDay([task('a', on(5))], 'title')).toBeNull();
  });
});
