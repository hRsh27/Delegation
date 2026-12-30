import { describe, expect, it } from 'vitest';
import type { OccupationFileRow } from '../../../api/admin';
import { matchDesignations } from './designationMatch';

const row = (name: string, occupation: string, email = '', active = true): OccupationFileRow => ({ name, email, occupation, active });
const person = (id: string, name: string, storeId: string | null = 'rohru', email = `${id}@work.com`) => {
  const [firstName = '', ...rest] = name.split(' ');
  return { id, firstName, lastName: rest.join(' ') || null, email, storeId };
};
const result = (files: OccupationFileRow[][], people: ReturnType<typeof person>[]) => {
  const { matches, notInApp } = matchDesignations(files, people);
  return { of: (id: string) => { const m = matches.get(id); return m && [m.occupation, m.sure]; }, notInApp };
};

describe('matchDesignations', () => {
  it('goes by email first, whatever the name, and by staff number when the domain is misspelt', () => {
    const r = result(
      [[row('Asha V', 'Driver', 'asha@work.com'), row('Suresh', 'Store Manager', 'emp008@wrk.com')]],
      [person('a', 'Asha Verma', 'rohru', 'Asha@work.com'), person('s', 'S Lal', 'rohru', 'emp008@work.com')],
    );
    expect(r.of('a')).toEqual(['Driver', true]);
    expect(r.of('s')).toEqual(['Store Manager', true]);
  });

  it('does not take two people for one because they share a mailbox name elsewhere', () => {
    expect(result([[row('Mohan', 'Driver', 'info@other.com')]], [person('a', 'Asha Verma', 'rohru', 'info@work.com')]).of('a')).toBeUndefined();
  });

  it('uses the full name when the email is different, in any order', () => {
    const r = result([[row('Kumari Anita', 'ASP CRM', 'x1@old.com')]], [person('s', 'Anita Kumari')]);
    expect(r.of('s')).toEqual(['ASP CRM', true]);
  });

  it('asks about names that are only nearly the same', () => {
    const r = result([[row('Krishnanu', 'Cashier'), row('Rohan Sharma', 'Billing Executive')]], [person('d', 'Krishnanoo'), person('n', 'Rohan')]);
    expect(r.of('d')).toEqual(['Cashier', false]);
    expect(r.of('n')).toEqual(['Billing Executive', false]);
  });

  it('leaves the choice open when one name has two designations', () => {
    const files = [[row('Pooja', 'NPS CRM'), row('Pooja', 'Sale Expert'), row('Lakshmi Devi', 'Driver'), row('Lakshmi Devi', 'Driver')]];
    const r = result(files, [person('k', 'Pooja'), person('s1', 'Lakshmi Devi'), person('s2', 'Lakshmi Devi')]);
    expect(r.of('k')).toEqual([null, false]);
    expect(r.of('s1')).toEqual(['Driver', true]);
    expect(r.of('s2')).toEqual(['Driver', true]);
  });

  it('leaves it open when two people have the name and the list has one', () => {
    const r = result([[row('Priya', 'GRE')]], [person('p1', 'Priya'), person('p2', 'Priya')]);
    expect([r.of('p1'), r.of('p2')]).toEqual([[null, false], [null, false]]);
  });

  it('reads a name in both lists as the one in the person’s own store', () => {
    const files = [
      [row('Meera', 'Sales Assistant'), row('Asha Verma', 'GRE'), row('Mohan Lal', 'Driver')],
      [row('Meera', 'CRM'), row('Ravi Kumar', 'GRE'), row('Neha Devi', 'Driver')],
    ];
    const r = result(files, [
      person('a', 'Asha Verma'), person('m', 'Mohan Lal'), person('r', 'Ravi Kumar', 'solan'), person('n', 'Neha Devi', 'solan'),
      person('m1', 'Meera'), person('m2', 'Meera', 'solan'),
    ]);
    expect(r.of('m1')).toEqual(['Sales Assistant', true]);
    expect(r.of('m2')).toEqual(['CRM', true]);
  });

  it('never gives a nearly-same name from another store', () => {
    const r = result([[row('Kiran', 'Sales Assistant'), row('Asha Verma', 'GRE')]], [person('a', 'Asha Verma'), person('p', 'Kiran Thakur', 'solan')]);
    expect(r.of('p')).toBeUndefined();
    expect(r.notInApp).toEqual(['Kiran']);
  });

  it('uses people marked as left only when nobody active fits', () => {
    const r = result(
      [[row('Divya', 'ASP CRM', '', false), row('Divya', 'QC'), row('Mahesh Lal', 'Account Executive', '', false), row('Vijay', 'QC', '', false)]],
      [person('p', 'Divya'), person('s', 'Mahesh Lal')],
    );
    expect(r.of('p')).toEqual(['QC', true]);
    expect(r.of('s')).toEqual(['Account Executive', true]);
    expect(r.notInApp).toEqual([]);
  });
});
