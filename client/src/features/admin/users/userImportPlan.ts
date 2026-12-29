import type { AdminUser, UserImportRow } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import { matchDesignations } from './designationMatch';

type Person = Pick<AdminUser, 'id' | 'firstName' | 'lastName' | 'email' | 'storeId'>;
type Place = { id: string; name: string };
type Dept = Pick<Department, 'id' | 'shortName' | 'storeId' | 'parentId' | 'occupations'>;

/** Someone in the app who looks like a row of the file. */
export interface LikelySame<P> {
  person: P;
  /** The same full name or mailbox; anything less may be someone else. */
  sure: boolean;
}

/** Rows whose person seems to be in the app already, even under another email. */
export const alreadyInApp = <P extends Person>(rows: readonly UserImportRow[], people: readonly P[]): ReadonlyMap<string, LikelySame<P>> => {
  const list = rows.map((r) => ({ name: [r.firstName, r.lastName].filter(Boolean).join(' '), email: r.email, occupation: r.occupation ?? '', active: !r.left }));
  const { matches } = matchDesignations([list], people);
  const same = new Map<string, LikelySame<P>>();
  for (const person of people) {
    const match = matches.get(person.id);
    for (const { email } of match?.found ?? []) {
      if (email && !(same.get(email)?.sure)) same.set(email, { person, sure: match!.sure });
    }
  }
  return same;
};

/** The store most of the people already in the app work in, when the file itself names none. */
export const guessStore = (same: Iterable<LikelySame<Person>>): string => {
  const counts = new Map<string, number>();
  let total = 0;
  for (const { person, sure } of same) {
    if (!sure || !person.storeId) continue;
    total++;
    counts.set(person.storeId, (counts.get(person.storeId) ?? 0) + 1);
  }
  const top = [...counts].sort((a, b) => b[1] - a[1])[0];
  return top && top[1] * 2 > total ? top[0] : '';
};

const wordsOf = (text: string) => text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

/** The main department that looks after a kind of work when none is named after it. */
const LOOKED_AFTER_BY: readonly { work: RegExp; department: RegExp }[] = [
  { work: /\b(house[\s-]?keep\w*|security|guard)\b/i, department: /^admin(istration)?$/i },
  { work: /\b(cashier|billing|accountant)\b/i, department: /^accounts?$/i },
  { work: /\bsales?\b/i, department: /^sales?$/i },
];

/**
 * The department this designation belongs to: one that already lists it, here or in another store, else one named in it
 * ("Security Guard" is Security), else the one that looks after that work (Admin).
 */
export const guessDepartment = (occupation: string, storeId: string, departments: readonly Dept[], stores: readonly Place[] = []): string => {
  if (!occupation) return '';
  const here = departments.filter((d) => !storeId || !d.storeId || d.storeId === storeId);
  const lists = (d: Dept) => (d.occupations ?? []).some((o) => o.name.toLowerCase() === occupation.toLowerCase());
  const only = (found: readonly Dept[]) => (found.length === 1 ? found[0]!.id : '');
  const namedElsewhere = new Set(departments.filter(lists).map((d) => d.shortName.toLowerCase()));
  const said = wordsOf(occupation);
  // Some are named with their store in them, such as "Rohru Housekeeping".
  const storeWords = new Map(stores.map((s) => [s.id, new Set(wordsOf(s.name))]));
  const nameWords = (d: Dept) => wordsOf(d.shortName).filter((word) => !(d.storeId && storeWords.get(d.storeId)?.has(word)));
  const named = here.filter((d) => {
    const name = nameWords(d);
    return name.length > 0 && name.every((word) => said.includes(word));
  });
  const longest = Math.max(0, ...named.map((d) => nameWords(d).length));
  const work = LOOKED_AFTER_BY.find((l) => l.work.test(occupation));
  return only(here.filter(lists))
    || only(here.filter((d) => namedElsewhere.has(d.shortName.toLowerCase())))
    || only(named.filter((d) => nameWords(d).length === longest))
    || (work ? only(here.filter((d) => !d.parentId && work.department.test(nameWords(d).join(' ')))) : '');
};

export interface DesignationGroup {
  key: string;
  occupation: string;
  storeId: string;
  count: number;
}

export const storeOf = (row: UserImportRow, fileStore: string) => row.storeId ?? fileStore;
export const groupKeyOf = (row: UserImportRow, fileStore: string) => `${storeOf(row, fileStore)}:${(row.occupation ?? '').toLowerCase()}`;

/** People the file gives no department for, by what they do and where, so a department is chosen once for all of them. */
export const designationGroups = (rows: readonly UserImportRow[], fileStore: string): DesignationGroup[] => {
  const groups = new Map<string, DesignationGroup>();
  for (const row of rows) {
    if (row.departmentId) continue;
    const key = groupKeyOf(row, fileStore);
    const group = groups.get(key) ?? { key, occupation: row.occupation ?? '', storeId: storeOf(row, fileStore), count: 0 };
    group.count++;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => Number(!a.occupation) - Number(!b.occupation) || b.count - a.count || a.occupation.localeCompare(b.occupation));
};

export const storeNameOf = (stores: readonly Place[], id: string | null) => stores.find((s) => s.id === id)?.name ?? null;
