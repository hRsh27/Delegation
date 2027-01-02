import { describe, expect, it } from 'vitest';
import type { UserImportRow } from '../../../api/admin';
import {
  accessExceptions, alreadyInApp, byStore, designationGroups, guessDepartment, guessStore, guessStoreNamed, importSummary, matchedGroups, nextAfter, pickedByAll, placeStatus, planRow, sectionOf,
  sharedDepartments, type NewPerson, type PlannedRow,
} from './userImportPlan';

const row = (firstName: string, email: string, occupation: string | null = null, more: Partial<UserImportRow> = {}): UserImportRow => ({
  rowIndex: 2, email, firstName, lastName: null, role: 'USER', roleText: null, roleMatched: true, occupation, employeeId: null, employeeIdProblem: null, left: false,
  departmentText: null, departmentId: null, departmentShared: false, storeText: null, storeId: null, phone: null, phoneInvalid: false,
  phoneText: null, gender: null, emailInvalid: false, duplicateInFile: false, alreadyExists: false, ...more,
});
const person = (id: string, firstName: string, lastName: string | null, storeId = 'rohru') => ({ id, firstName, lastName, email: `${id}@work.com`, storeId });
const dept = (id: string, shortName: string, storeId: string | null, ...occupations: string[]) => ({ id, shortName, storeId, occupations: occupations.map((name) => ({ id: name, name })) });

describe('alreadyInApp', () => {
  const people = [person('a', 'Asha', 'Verma'), person('r', 'Rohan', null)];
  const same = alreadyInApp([
    row('Asha', 'x1@old.com', 'GRE', { rowIndex: 2, lastName: 'Verma' }), row('Rohan', 'x2@old.com', 'Driver', { rowIndex: 3, lastName: 'Sharma' }), row('Kiran', 'x3@old.com', null, { rowIndex: 4 }),
  ], people);

  it('finds the same person under another email, and doubts a name that is only close', () => {
    expect(same.get(2)).toEqual({ person: people[0], sure: true });
    expect(same.get(3)).toEqual({ person: people[1], sure: false });
    expect(same.has(4)).toBe(false);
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
    ['Account Executive', 'acc', 'acc'],
    ['Cashier', 'acc', 'acc'],
    ['Sales Assistant', 'sales', 'sales'],
    ['Store Manager', '', ''],
  ])('puts %s in the main department, or in its own sub-department once there is one', (occupation, withoutSubs, withSubs) => {
    expect(guessDepartment(occupation, 'rohru', main, stores)).toBe(withoutSubs);
    expect(guessDepartment(occupation, 'rohru', [...main, sub('hk', 'Rohru Housekeeping', 'admin'), sub('sec', 'Security', 'admin')], stores)).toBe(withSubs);
  });
});

describe('guessDepartment, for two names of one job', () => {
  const both = (...departments: ReturnType<typeof dept>[]) => ['Security', 'Security Guard'].map((name) => guessDepartment(name, 'rohru', departments));
  const sales = (...names: string[]) => dept('sales', 'Sales', 'rohru', ...names);
  const admin = (...names: string[]) => dept('admin', 'Admin', 'rohru', ...names);

  it('goes where the other name is listed already, in this store or another', () => {
    expect(both(sales('Security'), admin())).toEqual(['sales', 'sales']);
    expect(both(sales(), admin(), dept('sales-s', 'Sales', 'solan', 'Security'))).toEqual(['sales', 'sales']);
  });
  it('goes to the one that looks after the work when two departments list it', () => {
    expect(both(sales('Security'), admin('Security Guard'))).toEqual(['admin', 'admin']);
  });
  it('does not take other work for the same job', () => {
    expect(guessDepartment('Sales Manager', 'rohru', [sales(), admin('Manager')])).toBe('sales');
    expect(guessDepartment('Security Guard', 'rohru', [sales('Housekeeping'), admin()])).toBe('admin');
  });
});

describe('planRow', () => {
  const inApp = { ...person('a', 'Asha', 'Verma'), isActive: true, role: 'USER' as const, employeeId: 'EMP-0001' };
  const facts = (current: string | null = null) => ({ occupationOf: () => current, employeeIds: new Map([['EMP-0001', inApp]]) });
  const plan = (r: UserImportRow, current: string | null = null, sure = true, who = inApp) => planRow(r, { person: who, sure }, facts(current));
  const asha = (occupation: string | null, more: Partial<UserImportRow> = {}) => row('Asha', 'a@work.com', occupation, { lastName: 'Verma', alreadyExists: true, ...more });

  it('adds a new person, and gives a designation to someone who has none', () => {
    expect(planRow(row('Kiran', 'k@work.com', 'Cashier'), undefined, facts())).toMatchObject({ kind: 'add', action: 'add' });
    expect(plan(asha('Cashier'))).toMatchObject({ kind: 'update', action: 'update', current: null });
  });

  it('asks before it changes a designation, or when the name is someone else’s', () => {
    const changed = plan(asha('Cashier'), 'GRE');
    expect(changed).toMatchObject({ kind: 'update', action: null, current: 'GRE' });
    expect(pickedByAll(changed)).toBe('update');
    const renamed = plan(asha('Cashier', { firstName: 'Sourav', lastName: null }));
    expect(renamed).toMatchObject({ kind: 'update', action: null, otherName: true });
    expect(pickedByAll(renamed)).toBeNull();
  });

  it('leaves alone those with nothing to change', () => {
    for (const planned of [plan(asha('cashier'), 'Cashier'), plan(asha(null)), plan(asha('Cashier', { left: true })), plan(asha('Cashier'), null, true, { ...inApp, isActive: false })]) {
      expect(planned).toMatchObject({ kind: 'done', action: null });
    }
  });

  it('gives the employee ID of the file, unless it is wrong or someone else’s', () => {
    expect(plan(asha('GRE', { employeeId: 'VJS0142' }), 'GRE')).toMatchObject({ kind: 'update', action: 'update', occupation: null, employeeId: 'VJS0142' });
    expect(plan(asha('GRE', { employeeId: 'EMP-0001' }), 'GRE')).toMatchObject({ kind: 'done' });
    expect(planRow(row('Kiran', 'k@work.com', 'GRE', { employeeId: 'EMP-0001' }), undefined, facts())).toMatchObject({ action: 'add', employeeId: null, idProblem: 'Employee ID EMP-0001 already belongs to Asha Verma' });
    expect(planRow(row('Kiran', 'k@work.com', 'GRE', { employeeId: 'V 1', employeeIdProblem: 'invalid' }), undefined, facts()).idProblem).toBe('Employee ID V 1 is not valid');
  });

  it('takes the same employee ID as proof of who a close name is', () => {
    expect(plan(row('Asha', 'x@old.com', 'GRE', { employeeId: 'EMP-0001' }), null, false)).toMatchObject({ kind: 'update', action: 'update', occupation: 'GRE' });
  });

  it('asks who a close name is, and blocks a row that can not be added', () => {
    expect(plan(row('Asha', 'x@old.com', 'GRE'), null, false)).toMatchObject({ kind: 'check', action: null, problem: null });
    expect(planRow(row('Kiran', '', 'GRE'), undefined, facts())).toMatchObject({ kind: 'blocked', problem: 'Email is missing' });
    expect(planRow(row('Kiran', 'k@work.com', 'GRE', { storeText: 'VJ Rohru' }), undefined, facts()).kind).toBe('add');
  });
});

describe('guessStoreNamed', () => {
  const stores = [{ id: 'solan', name: 'Solan' }, { id: 'rohru', name: 'Rohru' }];
  it.each([['VJ Gold Solan', 'solan'], ['VJ Rohru', 'rohru'], ['Solan and Rohru', ''], ['Accounts Department', '']])('reads %s', (text, id) => {
    expect(guessStoreNamed(text, stores)).toBe(id);
  });
});

describe('designationGroups', () => {
  const place = (occupation: string, departmentId: string | null = null) => ({ occupation, storeId: 'rohru', departmentId });

  it('puts people with the same designation and store together, the biggest group first', () => {
    expect(designationGroups([place(''), place('Cashier'), place('GRE'), place('gre')]).map((g) => [g.occupation, g.count, g.storeId])).toEqual([['GRE', 2, 'rohru'], ['Cashier', 1, 'rohru'], ['', 1, 'rohru']]);
  });

  it('leaves out people who have a department already', () => {
    expect(designationGroups([place('GRE', 'x'), place('GRE')])).toMatchObject([{ occupation: 'GRE', count: 1 }]);
  });
});

describe('matchedGroups', () => {
  const place = (occupation: string, departmentId: string | null) => ({ occupation, storeId: 'rohru', departmentId });

  it('shows each designation with the department it has, apart when they differ', () => {
    expect(matchedGroups([place('GRE', 'desk'), place('Sales Executive', 'sales'), place('gre', 'desk'), place('GRE', 'sales'), place('Worker', null)]).map((g) => [g.occupation, g.count, g.departmentId]))
      .toEqual([['GRE', 2, 'desk'], ['GRE', 1, 'sales'], ['Sales Executive', 1, 'sales']]);
  });
});

describe('sectionOf', () => {
  const plain = { kind: 'add', otherName: false, current: null, occupation: 'GRE', idProblem: null } as PlannedRow<unknown>;

  it('shows in full only people with something to look at', () => {
    expect(sectionOf(plain)).toBe('add');
    expect(sectionOf({ ...plain, idProblem: 'Employee ID x is not valid' })).toBe('employeeId');
    expect(sectionOf({ ...plain, kind: 'update' })).toBe('update');
    expect(sectionOf({ ...plain, kind: 'update', current: 'Cashier' })).toBe('confirm');
    expect(sectionOf({ ...plain, kind: 'update', otherName: true })).toBe('confirm');
    expect(sectionOf({ ...plain, kind: 'blocked', idProblem: 'x' })).toBe('blocked');
  });
});

describe('placeStatus', () => {
  it('waits only for designations without a department', () => {
    expect(placeStatus({ occupation: 'GRE', department: '', guessed: false })).toBe('pending');
    expect(placeStatus({ occupation: 'GRE', department: 'a', guessed: true })).toBe('guessed');
    expect(placeStatus({ occupation: 'GRE', department: 'a', guessed: false })).toBe('ready');
    expect(placeStatus({ occupation: '', department: '', guessed: false })).toBe('ready');
  });
});

describe('byStore', () => {
  it('sorts stores A-Z with no store last', () => {
    const groups = [{ storeId: '' }, { storeId: 's' }, { storeId: 'b' }, { storeId: 's' }];
    expect(byStore(groups, [{ id: 's', name: 'Solan' }, { id: 'b', name: 'Basal' }]).map((s) => [s.name, s.groups.length])).toEqual([['Basal', 1], ['Solan', 2], ['No store', 1]]);
  });
});

describe('sharedDepartments', () => {
  const dept = (id: string, shortName: string, storeId: string | null) => ({ id, name: storeId ? `${shortName} · ${storeId}` : shortName, shortName, storeId, parentId: null });
  const all = [dept('1', 'Sales', 'rohru'), dept('2', 'Sales', 'solan'), dept('3', 'Cash', 'solan'), dept('4', 'Admin', null)];

  it('offers one store everything it can use', () => {
    expect(sharedDepartments(all, ['solan']).map((d) => [d.label, d.idOf.get('solan')])).toEqual([['Admin', '4'], ['Cash', '3'], ['Sales', '2']]);
  });

  it('offers several stores only what all of them have, each its own', () => {
    const shared = sharedDepartments(all, ['solan', 'rohru']);
    expect(shared.map((d) => d.label)).toEqual(['Admin', 'Sales']);
    expect([...shared[1]!.idOf]).toEqual([['solan', '2'], ['rohru', '1']]);
  });

  it('has nothing to offer when nobody is ticked', () => {
    expect(sharedDepartments(all, [])).toEqual([]);
  });
});

describe('nextAfter', () => {
  it('goes one further each time and starts over at the end', () => {
    expect(nextAfter(['a', 'b'], null)).toBe('a');
    expect(nextAfter(['a', 'b'], 'a')).toBe('b');
    expect(nextAfter(['a', 'b'], 'b')).toBe('a');
    expect(nextAfter(['a', 'b'], 'gone')).toBe('a');
    expect(nextAfter([], null)).toBeUndefined();
  });
});

describe('accessExceptions', () => {
  const who = (rowIndex: number, role: NewPerson['role'], occupation = 'GRE') => ({ rowIndex, name: `P${rowIndex}`, occupation, storeId: 's', role });

  it('lists only those who are not a plain User, the same ones together', () => {
    const found = accessExceptions([who(2, 'USER'), who(3, 'MANAGER'), who(4, 'MANAGER'), who(5, 'SENIOR'), who(6, 'MANAGER', 'Cashier')]);
    expect(found.map((e) => [e.key, e.role, e.people.length])).toEqual([[3, 'MANAGER', 2], [5, 'SENIOR', 1], [6, 'MANAGER', 1]]);
  });
});

describe('importSummary', () => {
  it('says only what happens', () => {
    expect(importSummary({ added: 120, updated: 2, stores: 1, departments: 0 })).toBe('120 new, 2 updated, 1 new store');
    expect(importSummary({ added: 0, updated: 2, stores: 0, departments: 3 })).toBe('2 updated, 3 new departments');
  });
});
