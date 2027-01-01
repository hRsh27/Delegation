import { describe, expect, it } from 'vitest';
import { guessedFields, isRowResolved, isTatBad, routeOf, rowProblem, toApplyRow, type TicketReviewRow } from './ticketImportRows';

const row = (over: Partial<TicketReviewRow> = {}): TicketReviewRow => ({
  rowIndex: 2,
  raw: { title: 'Printer', labelNames: [] } as unknown as TicketReviewRow['raw'],
  title: 'Printer',
  description: 'Not printing',
  assigneeId: '',
  assigneeConfidence: 'none',
  departmentId: 'd1',
  departmentConfidence: 'exact',
  storeId: '',
  storeConfidence: 'none',
  categoryId: '',
  categoryConfidence: 'none',
  subcategoryId: '',
  subcategoryConfidence: 'none',
  priority: 'MEDIUM',
  tatHours: '',
  tatHoursInvalid: false,
  tagIds: [],
  unmatchedLabelNames: [],
  excluded: false,
  ...over,
});
const noSubs = () => false;

describe('ticket import rows', () => {
  it('routes by category first, then by team or person', () => {
    expect(routeOf(row({ categoryId: 'c1' }))).toBe('auto');
    expect(routeOf(row())).toBe('manual');
    expect(routeOf(row({ departmentId: '' }))).toBe('none');
  });

  it('needs a title, a description and somewhere to go', () => {
    expect(isRowResolved(row(), noSubs)).toBe(true);
    expect(isRowResolved(row({ title: ' ' }), noSubs)).toBe(false);
    expect(isRowResolved(row({ description: '' }), noSubs)).toBe(false);
    expect(isRowResolved(row({ departmentId: '' }), noSubs)).toBe(false);
  });

  it('needs a subcategory only when the category has some', () => {
    expect(isRowResolved(row({ categoryId: 'c1' }), () => true)).toBe(false);
    expect(isRowResolved(row({ categoryId: 'c1', subcategoryId: 's1' }), () => true)).toBe(true);
    expect(isRowResolved(row({ categoryId: 'c1' }), noSubs)).toBe(true);
  });

  it('stays unresolved while a name from the file matched nothing', () => {
    const raw = { title: 'Printer', labelNames: [], storeName: 'Solam' } as unknown as TicketReviewRow['raw'];
    expect(isRowResolved(row({ raw }), noSubs)).toBe(false);
    expect(isRowResolved(row({ raw, storeId: 's1' }), noSubs)).toBe(true);
  });

  it('takes hours above 0 and up to 90 days', () => {
    expect(isTatBad(row())).toBe(false);
    expect(isTatBad(row({ tatHours: '2160' }))).toBe(false);
    expect(isTatBad(row({ tatHours: '2161' }))).toBe(true);
    expect(isTatBad(row({ tatHours: '0' }))).toBe(true);
    expect(isTatBad(row({ tatHours: 'soon' }))).toBe(true);
    expect(isTatBad(row({ tatHoursInvalid: true }))).toBe(true);
  });

  it('sends blanks as missing, not as empty text', () => {
    expect(toApplyRow(row({ title: ' Printer ' }))).toEqual({
      rowIndex: 2, title: 'Printer', description: 'Not printing', priority: 'MEDIUM', departmentId: 'd1',
      assigneeId: undefined, storeId: undefined, categoryId: undefined, subcategoryId: undefined, tatHours: undefined, tagIds: undefined,
    });
  });

  it('says the one thing to fix next', () => {
    expect(rowProblem(row(), noSubs)).toBeNull();
    expect(rowProblem(row({ departmentId: '' }), noSubs)).toBe('Pick a category or a team');
    expect(rowProblem(row({ categoryId: 'c1' }), () => true)).toBe('Pick the problem');
    expect(rowProblem(row({ raw: { title: 'Printer', labelNames: [], assigneeName: 'Zed' }, departmentId: '' }), noSubs)).toBe('Nobody called Zed');
    expect(guessedFields(row({ departmentConfidence: 'fuzzy' }))).toEqual(['team']);
  });
});
