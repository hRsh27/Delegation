import type { AdminUser, ImportRole, UserImportRow } from '../../../api/admin';
import type { Department } from '../../../api/departments';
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
  { work: /\b(house[\s-]?keep\w*|security|guard)\b/i, department: /^admin(istration)?$/i },
  { work: /\b(cashier|billing|account\w*)\b/i, department: /^accounts?$/i },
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

export interface PersonToPlace {
  occupation: string;
  storeId: string;
  /** Null when neither the file nor the app says where they work. */
  departmentId: string | null;
  /** What they can see. Null for someone in the app, whose access stays as it is. */
  role: ImportRole | null;
}

export interface DesignationGroup {
  key: string;
  occupation: string;
  storeId: string;
  count: number;
  needsDepartment: boolean;
  /** The access of the new people in it. Empty when they differ, null when nobody is new. */
  role: ImportRole | '' | null;
}

export const groupKeyOf = ({ occupation, storeId }: Pick<PersonToPlace, 'occupation' | 'storeId'>) => `${storeId}:${occupation.toLowerCase()}`;

/** People by what they do and where, so a department and an access level are chosen once for all of them. */
export const designationGroups = (people: readonly PersonToPlace[]): DesignationGroup[] => {
  const groups = new Map<string, DesignationGroup>();
  for (const { occupation, storeId, departmentId, role } of people) {
    if (departmentId && !role) continue;
    const key = groupKeyOf({ occupation, storeId });
    const group = groups.get(key) ?? { key, occupation, storeId, count: 0, needsDepartment: false, role };
    group.count++;
    group.needsDepartment ||= !departmentId;
    if (role && group.role !== role) group.role = group.role === null ? role : '';
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => Number(!a.occupation) - Number(!b.occupation) || b.count - a.count || a.occupation.localeCompare(b.occupation));
};

export const storeNameOf = (stores: readonly Place[], id: string | null) => stores.find((s) => s.id === id)?.name ?? null;
