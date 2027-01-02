import type { AdminUser, ImportRole, UserImportRow } from '../../../api/admin';
import type { Department } from '../../../api/departments';
import { departmentPath } from '../../departments/departmentOptions';
import { closeNames, matchDesignations } from './designationMatch';
import { fullName } from './userDisplay';

type Person = Pick<AdminUser, 'id' | 'firstName' | 'lastName' | 'email' | 'storeId'>;
type Place = { id: string; name: string };
type Dept = Pick<Department, 'id' | 'shortName' | 'storeId' | 'parentId' | 'occupations'>;

/** Someone in the app who looks like a row of the file. */
export interface LikelySame<P> {
  person: P;
  /** The same full name or mailbox; anything less may be someone else. */
  sure: boolean;
}

/** Rows, by number, whose person seems to be in the app already, even under another email. */
export const alreadyInApp = <P extends Person>(rows: readonly UserImportRow[], people: readonly P[]): ReadonlyMap<number, LikelySame<P>> => {
  const list = rows.map((r) => ({ rowIndex: r.rowIndex, name: fullName(r), email: r.email, occupation: r.occupation ?? '', active: !r.left }));
  const { matches } = matchDesignations([list], people);
  const same = new Map<number, LikelySame<P>>();
  for (const person of people) {
    const match = matches.get(person.id);
    for (const { rowIndex } of match?.found ?? []) {
      if (rowIndex !== undefined && !same.get(rowIndex)?.sure) same.set(rowIndex, { person, sure: match!.sure });
    }
  }
  return same;
};

/** What saving does with a row. Null leaves it out. */
export type RowAction = 'add' | 'update' | null;
/** `update`: in the app, gets the designation. `check`: may be in the app. `left`: the file says they have left. `done`: in the app, nothing to change. */
export type RowKind = 'update' | 'add' | 'check' | 'left' | 'blocked' | 'done';

type AppPerson = Person & Pick<AdminUser, 'isActive' | 'role' | 'employeeId'>;

export interface PlannedRow<P> {
  row: UserImportRow;
  kind: RowKind;
  action: RowAction;
  person: P | null;
  /** The designation they have in the app now. */
  current: string | null;
  /** The designation to save. Null when the file gives none, or the one they have. */
  occupation: string | null;
  /** The employee ID to save, on the same terms. */
  employeeId: string | null;
  /** Why the employee ID of the file is not used. */
  idProblem: string | null;
  /** The email is theirs but the name is not, so it may be a shared or passed-on mailbox. */
  otherName: boolean;
  /** Why they can not be added as someone new. */
  problem: string | null;
}

const problemOf = (row: UserImportRow): string | null => {
  if (!row.firstName) return 'Name is missing';
  if (!row.email) return 'Email is missing';
  if (row.emailInvalid) return 'Email is not valid';
  if (row.phoneInvalid) return `Phone "${row.phoneText}" is not valid`;
  if (row.departmentShared) return `Several stores have "${row.departmentText}". Fill in the Store column`;
  if (row.departmentText && !row.departmentId) return `No department called "${row.departmentText}"`;
  if (!row.roleMatched) return `Access "${row.roleText}" is not recognised`;
  return null;
};

interface AppFacts<P> {
  /** What someone in the app does now. */
  occupationOf: (person: P) => string | null;
  /** Who has an employee ID now, by the ID in capitals. */
  employeeIds: ReadonlyMap<string, P>;
}

const sameText = (a: string | null | undefined, b: string | null | undefined) => (a ?? '').toLowerCase() === (b ?? '').toLowerCase();

const idProblemOf = <P extends AppPerson>({ employeeId, employeeIdProblem }: UserImportRow, person: P | null, employeeIds: AppFacts<P>['employeeIds']): string | null => {
  if (!employeeId) return null;
  if (employeeIdProblem === 'invalid') return `Employee ID ${employeeId} is not valid`;
  if (employeeIdProblem === 'twice') return `Employee ID ${employeeId} appears twice in the file`;
  const owner = employeeIds.get(employeeId);
  return owner && owner.id !== person?.id ? `Employee ID ${employeeId} already belongs to ${fullName(owner)}` : null;
};

/** Sorts one row of the file. Only what is certain is chosen beforehand: new people, and people whose designation does not change. */
export const planRow = <P extends AppPerson>(row: UserImportRow, match: LikelySame<P> | undefined, { occupationOf, employeeIds }: AppFacts<P>): PlannedRow<P> => {
  const person = match?.person ?? null;
  const current = person && occupationOf(person);
  const idProblem = idProblemOf(row, person, employeeIds);
  const base = {
    row, person, current, idProblem, otherName: false, problem: problemOf(row),
    occupation: sameText(row.occupation, current) ? null : row.occupation,
    employeeId: idProblem || sameText(row.employeeId, person?.employeeId) ? null : row.employeeId,
  };
  if (row.duplicateInFile) return { ...base, kind: 'blocked', action: null, problem: 'Email appears twice in the file' };
  // A name that is only close is settled by the same employee ID.
  if (person && (match?.sure || (row.employeeId && sameText(row.employeeId, person.employeeId)))) {
    const changes = !!(base.occupation || base.employeeId);
    if (!changes || row.left || !person.isActive || person.role === 'OWNER') return { ...base, kind: 'done', action: null };
    const otherName = !closeNames(fullName(row), fullName(person));
    return { ...base, kind: 'update', action: otherName || (current && base.occupation) ? null : 'update', otherName };
  }
  if (row.alreadyExists) return { ...base, kind: 'done', action: null };
  if (row.left) return { ...base, kind: base.problem ? 'blocked' : 'left', action: null };
  if (person && (!base.problem || base.occupation || base.employeeId)) return { ...base, kind: 'check', action: null };
  return base.problem ? { ...base, kind: 'blocked', action: null } : { ...base, kind: 'add', action: 'add' };
};

/** Someone who may be in the app can be taken as that person only when that changes something for them. */
export const canBeSame = ({ person, occupation, employeeId }: PlannedRow<AppPerson>) => !!person?.isActive && person.role !== 'OWNER' && !!(occupation || employeeId);

/** Pick all takes everyone except the doubtful ones, which are picked one by one. */
export const pickedByAll = ({ kind, otherName, action }: PlannedRow<unknown>): RowAction =>
  kind === 'add' ? 'add' : kind === 'update' && !otherName ? 'update' : action;

/** Where a row shows on the first screen. `confirm` and `employeeId` are people who go in, but with something to look at first. */
export type RowSection = RowKind | 'confirm' | 'employeeId';

export const sectionOf = ({ kind, otherName, current, occupation, idProblem }: PlannedRow<unknown>): RowSection => {
  if (kind === 'update' && (otherName || (current && occupation))) return 'confirm';
  return (kind === 'update' || kind === 'add') && idProblem ? 'employeeId' : kind;
};

export type SignIn = 'password' | 'code';

/** The choice for a store in the file that is no store at all, such as "Head office". */
export const NO_STORE = 'none';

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

/** The store a file means by another name, such as "VJ Rohru" for Rohru. Empty when none, or more than one, fits. */
export const guessStoreNamed = (text: string, stores: readonly Place[]): string => {
  const said = wordsOf(text);
  const found = stores.filter((s) => {
    const name = wordsOf(s.name);
    return name.length > 0 && name.every((word) => said.includes(word));
  });
  return found.length === 1 ? found[0]!.id : '';
};

/** The main department that looks after a kind of work when none is named after it. */
const LOOKED_AFTER_BY: readonly { work: RegExp; department: RegExp }[] = [
  { work: /\bhouse[\s-]?keep\w*\b/i, department: /^admin(istration)?$/i },
  { work: /\b(security|guard)\b/i, department: /^admin(istration)?$/i },
  { work: /\b(cashier|billing|account\w*)\b/i, department: /^accounts?$/i },
  { work: /\bsales?\b/i, department: /^sales?$/i },
];
const workOf = (occupation: string) => LOOKED_AFTER_BY.find((l) => l.work.test(occupation));

/** Two names for one job, such as "Security" and "Security Guard": the same kind of work, and one name holds all of the other. */
const sameJob = (a: string, b: string): boolean => {
  const [short, long] = [wordsOf(a), wordsOf(b)].sort((x, y) => x.length - y.length) as [string[], string[]];
  const work = workOf(a);
  return a.toLowerCase() === b.toLowerCase() || (!!work && work === workOf(b) && short.every((word) => long.includes(word)));
};

/**
 * The department this designation belongs to: one that already lists it or another name for the same job, here or in
 * another store, else one named in it ("Security Guard" is Security), else the one that looks after that work (Admin).
 */
export const guessDepartment = (occupation: string, storeId: string, departments: readonly Dept[], stores: readonly Place[] = []): string => {
  if (!occupation) return '';
  const here = departments.filter((d) => !storeId || !d.storeId || d.storeId === storeId);
  const lists = (d: Dept) => (d.occupations ?? []).some((o) => o.name.toLowerCase() === occupation.toLowerCase());
  const listsJob = (d: Dept) => (d.occupations ?? []).some((o) => sameJob(o.name, occupation));
  const only = (found: readonly Dept[]) => (found.length === 1 ? found[0]!.id : '');
  const namesWhere = (test: (d: Dept) => boolean) => new Set(departments.filter(test).map((d) => d.shortName.toLowerCase()));
  const said = wordsOf(occupation);
  // Some are named with their store in them, such as "Rohru Housekeeping".
  const storeWords = new Map(stores.map((s) => [s.id, new Set(wordsOf(s.name))]));
  const nameWords = (d: Dept) => wordsOf(d.shortName).filter((word) => !(d.storeId && storeWords.get(d.storeId)?.has(word)));
  const named = here.filter((d) => {
    const name = nameWords(d);
    return name.length > 0 && name.every((word) => said.includes(word));
  });
  const longest = Math.max(0, ...named.map((d) => nameWords(d).length));
  const work = workOf(occupation);
  const looksAfter = (d: Dept) => !!work && !d.parentId && work.department.test(nameWords(d).join(' '));
  /** When two departments list the job under different names, the one that looks after it is right for every name. */
  const listing = (test: (d: Dept) => boolean, testJob: (d: Dept) => boolean) => {
    const found = here.filter(testJob);
    return only(found) || only(found.filter(looksAfter)) || only(here.filter(test));
  };
  const elsewhere = namesWhere(lists);
  const jobElsewhere = namesWhere(listsJob);
  return listing(lists, listsJob)
    || listing((d) => elsewhere.has(d.shortName.toLowerCase()), (d) => jobElsewhere.has(d.shortName.toLowerCase()))
    || only(named.filter((d) => nameWords(d).length === longest))
    || only(here.filter(looksAfter));
};

export interface PersonToPlace {
  occupation: string;
  storeId: string;
  /** Null when neither the file nor the app says where they work. */
  departmentId: string | null;
}

export interface DesignationGroup {
  key: string;
  occupation: string;
  storeId: string;
  count: number;
}

export const groupKeyOf = ({ occupation, storeId }: Pick<PersonToPlace, 'occupation' | 'storeId'>) => `${storeId}:${occupation.toLowerCase()}`;

/** The same people together, the biggest group first and those without a designation last. */
const countTogether = <P extends Pick<PersonToPlace, 'occupation' | 'storeId'>>(people: readonly P[], keyOf: (person: P) => string): (P & DesignationGroup)[] => {
  const groups = new Map<string, P & DesignationGroup>();
  for (const person of people) {
    const key = keyOf(person);
    const group = groups.get(key);
    if (group) group.count++;
    else groups.set(key, { ...person, key, count: 1 });
  }
  return [...groups.values()].sort((a, b) => Number(!a.occupation) - Number(!b.occupation) || b.count - a.count || a.occupation.localeCompare(b.occupation));
};

/** People without a department by what they do and where, so one is chosen once for all of them. */
export const designationGroups = (people: readonly PersonToPlace[]): DesignationGroup[] =>
  countTogether(people.filter((p) => !p.departmentId), groupKeyOf);

/** People whose department is known already, from the file or the app. */
export interface MatchedGroup extends DesignationGroup {
  departmentId: string;
}

export const matchedGroups = (people: readonly PersonToPlace[]): MatchedGroup[] =>
  countTogether(people.flatMap((p) => (p.departmentId ? [{ ...p, departmentId: p.departmentId }] : [])), (p) => `${groupKeyOf(p)}:${p.departmentId}`);

/** `pending` still needs a department. `guessed` has one we chose. Someone without a designation may go without. */
export type PlaceStatus = 'pending' | 'guessed' | 'ready';

export const placeStatus = ({ occupation, department, guessed }: { occupation: string; department: string; guessed: boolean }): PlaceStatus =>
  department ? (guessed ? 'guessed' : 'ready') : occupation ? 'pending' : 'ready';

/** Designations under their store, stores A-Z and those without one last. */
export const byStore = <G extends { storeId: string }>(groups: readonly G[], stores: readonly Place[]): { storeId: string; name: string; groups: G[] }[] =>
  [...new Set(groups.map((g) => g.storeId))]
    .map((storeId) => ({ storeId, name: storeNameOf(stores, storeId) ?? '', groups: groups.filter((g) => g.storeId === storeId) }))
    .sort((a, b) => Number(!a.storeId) - Number(!b.storeId) || a.name.localeCompare(b.name))
    .map((g) => ({ ...g, name: g.name || 'No store' }));

type NamedDept = Pick<Department, 'id' | 'name' | 'shortName' | 'storeId' | 'parentId'>;

/** One choice for designations of several stores: each store's own department of that name. */
export interface SharedDepartment {
  value: string;
  label: string;
  idOf: ReadonlyMap<string, string>;
}

/** The departments that all of these stores have, so one choice can place people of every one of them. */
export const sharedDepartments = (departments: readonly NamedDept[], storeIds: readonly string[]): SharedDepartment[] => {
  const [only] = storeIds;
  if (only !== undefined && storeIds.length === 1) {
    return departments
      .filter((d) => !only || !d.storeId || d.storeId === only)
      .map((d) => ({ value: d.id, label: only ? departmentPath(d) : d.name, idOf: new Map([[only, d.id]]) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }
  const choices = new Map<string, { value: string; label: string; idOf: Map<string, string> }>();
  for (const storeId of storeIds) {
    for (const d of departments) {
      if (d.storeId && d.storeId !== storeId) continue;
      const label = departmentPath(d);
      const value = label.toLowerCase();
      const choice = choices.get(value) ?? { value, label, idOf: new Map<string, string>() };
      // The store's own department goes before one of the whole company.
      if (d.storeId || !choice.idOf.has(storeId)) choice.idOf.set(storeId, d.id);
      choices.set(value, choice);
    }
  }
  return [...choices.values()].filter((c) => c.idOf.size === storeIds.length).sort((a, b) => a.label.localeCompare(b.label));
};

/** The next one still to fill in after `last`, starting over at the end. */
export const nextAfter = (ids: readonly string[], last: string | null): string | undefined => ids[(last === null ? 0 : ids.indexOf(last) + 1) % ids.length];

export interface NewPerson {
  rowIndex: number;
  name: string;
  occupation: string;
  storeId: string;
  role: ImportRole;
}

/** New people of one designation and store who see more than their own work. */
export interface AccessException {
  key: number;
  people: readonly NewPerson[];
  role: ImportRole;
}

/** Everyone starts as User, so only the others are listed, in the order of the file. */
export const accessExceptions = (people: readonly NewPerson[]): AccessException[] => {
  const found = new Map<string, NewPerson[]>();
  for (const person of people) {
    if (person.role === 'USER') continue;
    const key = `${groupKeyOf(person)}:${person.role}`;
    found.set(key, [...(found.get(key) ?? []), person]);
  }
  return [...found.values()].map((same) => ({ key: same[0]!.rowIndex, people: same, role: same[0]!.role }));
};

interface ImportCounts {
  added: number;
  updated: number;
  stores: number;
  departments: number;
}

/** "120 new, 2 updated, 1 new store". */
export const importSummary = ({ added, updated, stores, departments }: ImportCounts): string =>
  [
    added > 0 && `${added} new`,
    updated > 0 && `${updated} updated`,
    stores > 0 && `${stores} new ${stores === 1 ? 'store' : 'stores'}`,
    departments > 0 && `${departments} new ${departments === 1 ? 'department' : 'departments'}`,
  ].filter(Boolean).join(', ');

export const storeNameOf = (stores: readonly Place[], id: string | null) => stores.find((s) => s.id === id)?.name ?? null;
