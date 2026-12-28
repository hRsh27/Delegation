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
}

export const auditStatus = (item: ChecklistInstanceItem, s: ChecklistInstanceItemSubmission): AuditStatus => {
  if (s.isDone && s.isNotApplicable) return 'na';
  if (owesPhoto(item, s)) return 'photo';
  if (s.isDone) return s.accessories.some(a => !a.checked) ? 'flagged' : 'done';
  // Sent back by the reviewer. Everyone the reviewer left out is still done.
  if (item.sendBackNote) return 'fix';
  const started = s.accessories.some(a => a.checked) || (s.images?.length ?? 0) > 0 || !!s.remarks?.trim();
  return started ? 'progress' : 'new';
};

export const uniformLabel = (submission: Pick<ChecklistInstanceItemSubmission, 'dressType'> | null | undefined): string | null =>
  submission?.dressType?.name ?? null;

export const dressTypeChoices = (
  options: ChecklistAuditDressTypeOption[] | undefined,
  gender: 'FEMALE' | 'MALE' | null | undefined,
): ChecklistAuditDressTypeOption[] =>
  (options ?? []).filter(o => !o.gender || !gender || o.gender === gender);
