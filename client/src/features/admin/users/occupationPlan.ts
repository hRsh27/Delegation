import type { AdminUser, OccupationSuggestion } from '../../../api/admin';
import type { DesignationMatch } from './designationMatch';
import { fullName } from './userDisplay';

export interface PersonToSet {
  user: AdminUser;
  /** Already chosen when the list opens. */
  suggested: string | null;
  checklists: string[];
  /** What the staff list says, shown when a person should check it. */
  found: DesignationMatch['found'];
}

/** `check`: names in the staff list that may be someone else. `kept`: already have another occupation. `rest`: nothing says what they do. */
type SpecialGroup = 'check' | 'kept' | 'rest';

export interface OccupationGroup {
  kind: SpecialGroup | 'known';
  title: string;
  people: PersonToSet[];
}

const TITLE: Record<SpecialGroup, string> = {
  check: 'Check these names',
  kept: 'Already have an occupation',
  rest: 'Choose for these people',
};
const ORDER: Record<OccupationGroup['kind'], number> = { check: 0, known: 1, kept: 2, rest: 3 };

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** People in service whose occupation this viewer can set. */
export const canHaveOccupation = (user: AdminUser, viewerIsPc: boolean) =>
  user.isActive && user.role !== 'OWNER' && !(viewerIsPc && user.role === 'ADMIN');

interface Sources {
  people: readonly AdminUser[];
  suggestions: readonly OccupationSuggestion[];
  occupationNames: ReadonlyMap<string, string>;
  /** From the staff lists. Null before any was read. */
  matches: ReadonlyMap<string, DesignationMatch> | null;
}

/** Everyone who needs a look, under what they do: from the staff list where it knows them, else from their checklists. */
export const occupationGroups = ({ people, suggestions, occupationNames, matches }: Sources): OccupationGroup[] => {
  const suggestionOf = new Map(suggestions.map((s) => [s.userId, s]));
  const groups = new Map<string, OccupationGroup>();
  const put = (kind: OccupationGroup['kind'], title: string, person: PersonToSet) => {
    const key = `${kind}:${title.toLowerCase()}`;
    const group = groups.get(key) ?? { kind, title, people: [] };
    group.people.push(person);
    groups.set(key, group);
  };

  for (const user of people) {
    if (!user.departmentId) continue;
    const current = occupationNames.get(user.occupationId ?? '') ?? null;
    const match = matches?.get(user.id);
    const { occupation: fromChecklists = null, checklists = [] } = suggestionOf.get(user.id) ?? {};
    if (current) {
      if (match && !match.found.some((f) => same(f.occupation, current))) put('kept', TITLE.kept, { user, suggested: current, checklists: [], found: match.found });
    } else if (match?.sure && match.occupation) {
      put('known', match.occupation, { user, suggested: match.occupation, checklists, found: [] });
    } else if (match) {
      put('check', TITLE.check, { user, suggested: match.occupation, checklists, found: match.found });
    } else if (fromChecklists) {
      put('known', fromChecklists, { user, suggested: fromChecklists, checklists, found: [] });
    } else {
      put('rest', TITLE.rest, { user, suggested: null, checklists, found: [] });
    }
  }

  for (const group of groups.values()) group.people.sort((a, b) => fullName(a.user).localeCompare(fullName(b.user)));
  return [...groups.values()].sort((a, b) => ORDER[a.kind] - ORDER[b.kind] || a.title.localeCompare(b.title));
};
