import { describe, expect, it } from 'vitest';
import type { UserImportRow } from '../../../api/admin';
import { alreadyInApp, designationGroups, guessDepartment, guessStore } from './userImportPlan';

const row = (firstName: string, email: string, occupation: string | null = null, more: Partial<UserImportRow> = {}): UserImportRow => ({
  rowIndex: 2, email, firstName, lastName: null, role: 'USER', roleText: null, roleMatched: true, occupation, left: false,
  departmentText: null, departmentId: null, departmentShared: false, storeText: null, storeId: null, phone: null, phoneInvalid: false,
  phoneText: null, gender: null, emailInvalid: false, duplicateInFile: false, alreadyExists: false, ...more,
});
const person = (id: string, firstName: string, lastName: string | null, storeId = 'rohru') => ({ id, firstName, lastName, email: `${id}@work.com`, storeId });
const dept = (id: string, shortName: string, storeId: string | null, ...occupations: string[]) => ({ id, shortName, storeId, occupations: occupations.map((name) => ({ id: name, name })) });

describe('alreadyInApp', () => {
  const people = [person('a', 'Asha', 'Verma'), person('r', 'Rohan', null)];
  const same = alreadyInApp([row('Asha', 'x1@old.com', 'GRE', { lastName: 'Verma' }), row('Rohan', 'x2@old.com', 'Driver', { lastName: 'Sharma' }), row('Kiran', 'x3@old.com')], people);

  it('finds the same person under another email, and doubts a name that is only close', () => {
    expect(same.get('x1@old.com')).toEqual({ person: people[0], sure: true });
    expect(same.get('x2@old.com')).toEqual({ person: people[1], sure: false });
    expect(same.has('x3@old.com')).toBe(false);
  });

  it('takes the store from the people it is sure about', () => {
    expect(guessStore(same.values())).toBe('rohru');
    expect(guessStore([])).toBe('');
  });
});

describe('guessDepartment', () => {
  const departments = [
    dept('sales', 'Sales', 'rohru'), dept('jc', 'Jewel Club', 'rohru'), dept('desk', 'Front Desk', 'rohru', 'GRE'), dept('acc', 'Accounts', 'rohru'),
    dept('sales-s', 'Sales', 'solan'), dept('acc-s', 'Accounts', 'solan', 'Cashier'),
  ];
  it.each([
    ['gre', 'desk'],
    ['Cashier', 'acc'],
    ['Sales Assistant', 'sales'],
    ['Jewel Club Executive', 'jc'],
    ['Store Manager', ''],
    ['', ''],
  ])('puts %s in the right department of the store', (occupation, id) => {
    expect(guessDepartment(occupation, 'rohru', departments)).toBe(id);
  });
  it('does not pick between two stores', () => {
    expect(guessDepartment('Sales Assistant', '', departments)).toBe('');
  });
});

describe('guessDepartment, by who looks after the work', () => {
  const stores = [{ id: 'rohru', name: 'Rohru' }];
  const sub = (id: string, shortName: string, parentId: string) => ({ ...dept(id, shortName, 'rohru'), parentId });
  const main = [dept('sales', 'Sales Rohru', 'rohru'), dept('acc', 'Account', 'rohru'), dept('admin', 'Admin', 'rohru')];
  it.each([
    ['Housekeeping Supervisor', 'admin', 'hk'],
    ['Security Guard', 'admin', 'sec'],
    ['Security', 'admin', 'sec'],
    ['Billing Executive', 'acc', 'acc'],
    ['Cashier', 'acc', 'acc'],
    ['Sales Assistant', 'sales', 'sales'],
    ['Store Manager', '', ''],
  ])('puts %s in the main department, or in its own sub-department once there is one', (occupation, withoutSubs, withSubs) => {
    expect(guessDepartment(occupation, 'rohru', main, stores)).toBe(withoutSubs);
    expect(guessDepartment(occupation, 'rohru', [...main, sub('hk', 'Rohru Housekeeping', 'admin'), sub('sec', 'Security', 'admin')], stores)).toBe(withSubs);
  });
});

describe('designationGroups', () => {
  it('groups people without a department, the biggest first and those without a designation last', () => {
    const rows = [row('A', 'a'), row('B', 'b', 'Cashier'), row('C', 'c', 'GRE'), row('D', 'd', 'gre'), row('E', 'e', 'GRE', { departmentId: 'x' })];
    expect(designationGroups(rows, 'rohru').map((g) => [g.occupation, g.count, g.storeId])).toEqual([['GRE', 2, 'rohru'], ['Cashier', 1, 'rohru'], ['', 1, 'rohru']]);
  });
});
