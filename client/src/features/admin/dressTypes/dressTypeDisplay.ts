import type { DressTypeOverview } from '../../../api/dressTypes';

const WEARER = { FEMALE: 'Women', MALE: 'Men' } as const;

/** A type added by hand is for anyone unless it says so. A mixed list from an audit just names no one. */
export const wearerText = ({ gender, source }: Pick<DressTypeOverview, 'gender' | 'source'>): string | null =>
  gender ? WEARER[gender] : source === 'TYPE' ? 'Anyone' : null;

export const thingsToCheck = (count: number) => `${count} ${count === 1 ? 'thing' : 'things'} to check`;

export const offText = ({ isActive, source }: Pick<DressTypeOverview, 'isActive' | 'source'>): string | null =>
  isActive ? null : source === 'AUDIT' ? 'Audit is paused' : 'Turned off';

export const auditPath = (id: string) => `/admin/scheduled-checklists/builder/${id}?step=items`;
