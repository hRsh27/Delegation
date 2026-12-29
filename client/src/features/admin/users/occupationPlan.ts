import type { AdminUser, OccupationSuggestion } from '../../../api/admin';
import { fullName } from './userDisplay';

export interface PersonToSet {
  user: AdminUser;
  suggested: string | null;
  checklists: string[];
}

export interface OccupationGroup {
  /** Null for people whose checklists don't say what they do. */
  suggested: string | null;
  people: PersonToSet[];
}

/** Active people this viewer can change who have no occupation yet. */
export const lacksOccupation = (user: AdminUser, canChange: (user: AdminUser) => boolean) =>
  user.isActive && !user.occupationId && user.role !== 'OWNER' && canChange(user);

/** People under what their checklists say they do, A-Z, and those to choose by hand last. */
export const groupBySuggestion = (suggestions: readonly OccupationSuggestion[], usersById: ReadonlyMap<string, AdminUser>): OccupationGroup[] => {
  const groups = new Map<string | null, PersonToSet[]>();
  for (const { userId, occupation, checklists } of suggestions) {
    const user = usersById.get(userId);
    if (user?.departmentId) groups.set(occupation, [...(groups.get(occupation) ?? []), { user, suggested: occupation, checklists }]);
  }
  return [...groups]
    .map(([suggested, people]) => ({ suggested, people: people.sort((a, b) => fullName(a.user).localeCompare(fullName(b.user))) }))
    .sort((a, b) => Number(a.suggested === null) - Number(b.suggested === null) || (a.suggested ?? '').localeCompare(b.suggested ?? ''));
};

/** One save per occupation, in parts the server takes. */
export const occupationBatches = (chosen: readonly { id: string; occupation: string }[], limit: number): { occupation: string; ids: string[] }[] => {
  const byOccupation = new Map<string, string[]>();
  for (const { id, occupation } of chosen) {
    if (occupation) byOccupation.set(occupation, [...(byOccupation.get(occupation) ?? []), id]);
  }
  return [...byOccupation].flatMap(([occupation, ids]) =>
    Array.from({ length: Math.ceil(ids.length / limit) }, (_, i) => ({ occupation, ids: ids.slice(i * limit, (i + 1) * limit) })));
};
