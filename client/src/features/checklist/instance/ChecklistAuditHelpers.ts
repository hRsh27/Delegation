import type {
  ChecklistAuditDressTypeOption,
  ChecklistInstanceItem,
  ChecklistInstanceItemSubmission,
} from '../../../api/checklistInstances';
import { owesPhoto } from '../teamCheckPhotos';

export type AuditStatus = 'new' | 'fix' | 'progress' | 'photo' | 'done' | 'flagged' | 'na';

export interface AuditPerson {
  id:     string;
  name:   string;
  isMe:   boolean;
  store:  string | null;
  occupation: string | null;
  status: AuditStatus;
  dressType: string | null;
  score: number | null;
  missedCritical: boolean;
  ticked: number;
  total: number;
}

export const auditStatus = (item: ChecklistInstanceItem, s: ChecklistInstanceItemSubmission): AuditStatus => {
  if (s.isDone && s.isNotApplicable) return 'na';
  if (owesPhoto(item, s)) return 'photo';
  if (s.isDone) return s.accessories.some(a => !a.checked) ? 'flagged' : 'done';
  // Sent back by the reviewer. Everyone the reviewer left out is still done.
  if (item.sendBackNote) return 'fix';
  const started = s.accessories.some(a => a.checked) || (s.images?.length ?? 0) > 0 || (s.proofs?.length ?? 0) > 0 || !!s.remarks?.trim();
  return started ? 'progress' : 'new';
};

/** What a status alone does not say. Not started and all good need no words: their icon is enough. */
export const statusDetail = ({ status, ticked, total, missedCritical }: AuditPerson): string | null => {
  switch (status) {
    case 'progress': return total > 0 ? `${ticked} of ${total} ticked` : 'In progress';
    case 'photo':    return 'Photo needed';
    case 'flagged':  return `${total - ticked} missing${missedCritical ? ', critical item' : ''}`;
    case 'fix':      return 'Sent back';
    case 'na':       return 'Not applicable';
    default:         return null;
  }
};

/** What is still to do on a list of people, in a few words. */
export const peopleLeftText = (people: readonly Pick<AuditPerson, 'status'>[]): string => {
  const photos = people.filter(p => p.status === 'photo').length;
  const left = people.filter(p => p.status === 'new' || p.status === 'progress' || p.status === 'fix').length;
  const photoText = photos > 0 ? `${photos} ${photos === 1 ? 'photo' : 'photos'} needed` : null;
  return [left > 0 ? `${left} left to check` : photoText ? null : 'Everyone is checked', photoText].filter(Boolean).join(', ');
};

export const uniformLabel = (submission: Pick<ChecklistInstanceItemSubmission, 'dressType'> | null | undefined): string | null =>
  submission?.dressType?.name ?? null;

export const dressTypeChoices = (
  options: ChecklistAuditDressTypeOption[] | undefined,
  gender: 'FEMALE' | 'MALE' | null | undefined,
): ChecklistAuditDressTypeOption[] =>
  (options ?? []).filter(o => !o.gender || !gender || o.gender === gender);
