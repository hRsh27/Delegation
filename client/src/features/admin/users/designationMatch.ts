import type { AdminUser, OccupationFileRow } from '../../../api/admin';
import { fullName } from './userDisplay';

/** What a staff list says about someone in the app. */
export interface DesignationMatch {
  /** Null when the list has several answers and only a person can tell which is right. */
  occupation: string | null;
  /** True for the same email or full name in the same store; anything less is for a person to check. */
  sure: boolean;
  /** The names in the list, with their designations. */
  found: { name: string; occupation: string; rowIndex?: number }[];
}

type ListRow = OccupationFileRow & { rowIndex?: number };

type Person = Pick<AdminUser, 'id' | 'firstName' | 'lastName' | 'email' | 'storeId'>;
type Row = ListRow & { file: number; words: string[] };

const wordsOf = (name: string) => name.toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^\p{L}\p{M}]+/u).filter(Boolean);
const nameKey = (words: readonly string[]) => [...words].sort().join(' ');
const mailbox = (email: string) => email.toLowerCase().split('@')[0] ?? '';

/** A mailbox with a staff number in it is the same person even when the domain is misspelt. */
const sameEmail = (a: string, b: string) => !!a && (a.toLowerCase() === b.toLowerCase() || (/\d/.test(mailbox(a)) && mailbox(a) === mailbox(b)));

const lettersApart = (a: string, b: string): number => {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j]! + 1, next[j - 1]! + 1, row[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length]!;
};
const sameWord = (a: string, b: string) => {
  const longest = Math.max(a.length, b.length);
  return a === b || lettersApart(a, b) <= (longest >= 8 ? 2 : longest >= 5 ? 1 : 0);
};
/** "Rohan" and "Rohan Sharma", or "Krishnanu" and "Krishnanoo": every word of the shorter name is in the longer one. */
const closeName = (a: readonly string[], b: readonly string[]) => {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length > 0 && short.every((word) => long.some((other) => sameWord(word, other)));
};

export const closeNames = (a: string, b: string) => closeName(wordsOf(a), wordsOf(b));

const add = <K, V>(map: Map<K, V[]>, key: K, value: V) => map.set(key, [...(map.get(key) ?? []), value]);

/** The store most of a file's people work in, so a common name is read as the one in that store. */
const storeOfFiles = (matched: ReadonlyMap<Person, Row>): ReadonlyMap<number, string> => {
  const seen = new Map<number, string[]>();
  for (const [person, row] of matched) if (person.storeId) add(seen, row.file, person.storeId);
  const stores = new Map<number, string>();
  for (const [file, ids] of seen) {
    const count = (id: string) => ids.filter((other) => other === id).length;
    const top = ids.reduce((best, id) => (count(id) > count(best) ? id : best));
    if (count(top) * 2 > ids.length) stores.set(file, top);
  }
  return stores;
};

/** Finds each person in the staff lists: by email first, then by full name, then by a name that is nearly the same. */
export const matchDesignations = (files: readonly (readonly ListRow[])[], people: readonly Person[]) => {
  const rows: Row[] = files.flatMap((file, i) => file.map((row) => ({ ...row, file: i, words: wordsOf(row.name) })));
  const ordered = [...rows.filter((r) => r.active), ...rows.filter((r) => !r.active)];
  const matches = new Map<string, DesignationMatch>();
  const used = new Set<Row>();
  const wordsById = new Map(people.map((p) => [p.id, wordsOf(fullName(p))]));
  const keyOf = (p: Person) => nameKey(wordsById.get(p.id)!);

  const byEmail = new Map<Person, Row>();
  for (const person of people) {
    const row = ordered.find((r) => sameEmail(r.email, person.email));
    if (!row) continue;
    byEmail.set(person, row);
    // The same mailbox listed again, such as an old entry, is this person too.
    for (const r of rows) if (sameEmail(r.email, person.email)) used.add(r);
    matches.set(person.id, { occupation: row.occupation, sure: true, found: [row] });
  }

  const rowsByName = new Map<string, Row[]>();
  for (const row of ordered) add(rowsByName, nameKey(row.words), row);
  const free = (list: readonly Row[]) => {
    const left = list.filter((r) => !used.has(r));
    return left.some((r) => r.active) ? left.filter((r) => r.active) : left;
  };
  const nameHits = new Map(byEmail);
  for (const person of people) {
    const same = free(rowsByName.get(keyOf(person)) ?? []);
    if (!matches.has(person.id) && same.length === 1) nameHits.set(person, same[0]!);
  }
  const storeOf = storeOfFiles(nameHits);
  const elsewhere = (person: Person, row: Row) => !!person.storeId && storeOf.has(row.file) && storeOf.get(row.file) !== person.storeId;

  const settle = (group: readonly Person[], candidates: readonly Row[], sure: boolean) => {
    const answers = new Set(candidates.map((r) => r.occupation.toLowerCase()));
    const certain = answers.size === 1 && group.length <= candidates.length;
    for (const person of group) matches.set(person.id, { occupation: certain ? candidates[0]!.occupation : null, sure: sure && certain, found: [...candidates] });
    for (const row of candidates) used.add(row);
  };

  const sameNames = new Map<string, Person[]>();
  for (const person of people) if (!matches.has(person.id)) add(sameNames, keyOf(person), person);
  const awayFromStore: Person[] = [];
  for (const [key, group] of sameNames) {
    const byStore = new Map<string | null, Person[]>();
    for (const person of group) add(byStore, person.storeId, person);
    for (const inStore of byStore.values()) {
      const here = free(rowsByName.get(key) ?? []).filter((row) => !elsewhere(inStore[0]!, row));
      if (here.length) settle(inStore, here, true);
      else awayFromStore.push(...inStore);
    }
  }
  for (const person of awayFromStore) {
    const same = free(rowsByName.get(keyOf(person)) ?? []);
    if (same.length) settle([person], same, false);
  }

  const near = people.filter((p) => !matches.has(p.id)).map((person) => ({
    person,
    candidates: free(ordered.filter((row) => !elsewhere(person, row) && closeName(row.words, wordsById.get(person.id)!))),
  }));
  const wanted = new Map<Row, number>();
  for (const { candidates } of near) for (const row of candidates) wanted.set(row, (wanted.get(row) ?? 0) + 1);
  for (const { person, candidates } of near) {
    if (!candidates.length) continue;
    const one = candidates.length === 1 && wanted.get(candidates[0]!) === 1;
    matches.set(person.id, { occupation: one ? candidates[0]!.occupation : null, sure: false, found: candidates });
    for (const row of candidates) used.add(row);
  }

  return { matches, notInApp: ordered.filter((row) => row.active && !used.has(row)).map((row) => row.name || row.email) };
};
