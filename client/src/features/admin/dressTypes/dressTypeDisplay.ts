import { MUTED_TONE, type BadgeTone } from '../../../components/idBadge/idBadgeTone';
import type { DressTypeOverview } from '../../../api/dressTypes';

const WEARER = { FEMALE: 'Women', MALE: 'Men' } as const;

/** A type added by hand is for anyone unless it says so. A mixed list from an audit just names no one. */
export const wearerText = ({ gender, source }: Pick<DressTypeOverview, 'gender' | 'source'>): string | null =>
  gender ? WEARER[gender] : source === 'TYPE' ? 'Anyone' : null;

const WEARER_TONE: Record<'FEMALE' | 'MALE' | 'ANY', BadgeTone> = {
  FEMALE: { band: '', solid: 'bg-solid-delegation' },
  MALE: { band: '', solid: 'bg-solid-checklist' },
  ANY: { band: '', solid: 'bg-solid-ticket' },
};

/** Women, men and everyone each keep one colour, so a long list reads at a glance. */
export const wearerTone = ({ gender, isActive }: Pick<DressTypeOverview, 'gender' | 'isActive'>): BadgeTone =>
  isActive ? WEARER_TONE[gender ?? 'ANY'] : MUTED_TONE;

/** The other lists each person is on in the same audits, by person. */
export const otherListsByPerson = (type: DressTypeOverview, types: readonly DressTypeOverview[]): ReadonlyMap<string, string> => {
  const audits = new Set(type.audits.map((audit) => audit.id));
  const names = new Map<string, string>();
  for (const other of types) {
    if (other.id === type.id || !other.audits.some((audit) => audits.has(audit.id))) continue;
    for (const { id } of other.people) names.set(id, names.has(id) ? `${names.get(id)}, ${other.name}` : other.name);
  }
  return names;
};

export const thingsToCheck = (count: number) => `${count} ${count === 1 ? 'thing' : 'things'} to check`;

export const offText = ({ isActive, source }: Pick<DressTypeOverview, 'isActive' | 'source'>): string | null =>
  isActive ? null : source === 'AUDIT' ? 'Audit is paused' : 'Turned off';

export const auditPath = (id: string) => `/admin/scheduled-checklists/builder/${id}?step=items`;
