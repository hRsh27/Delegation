import { itemFlags } from '../checklist/instance/reviewFlags';
import { isFailedPhoto, qualityFlagsOf } from '../checklist/photoQuality';
import type { EvidenceImage } from '../checklist/instance/EvidenceThumb';
import type { ChecklistInstanceItem } from '../../api/checklistInstances';
import type { PreviewItem } from './checklistSummary';

export interface SendBackPayload {
  itemIds: string[];
  note: string;
  fixByHours?: number | null;
  photoOnlyItemIds?: string[];
  /** Who each team check goes back for, by their submission id. */
  submissionIds?: string[];
}

export interface CorrectionPerson {
  id: string;
  name: string;
  missing: string[];
}

export interface CorrectionItem {
  id: string;
  label: string;
  problems: string[];
  photos: EvidenceImage[];
  canPhotoOnly: boolean;
  /** The people a team check covers. Empty for every other question. */
  people: CorrectionPerson[];
}

const PHOTO_PROBLEMS: ReadonlySet<string> = new Set(['Photo not clear', 'Old photo', 'Missing photo', 'Not live']);
const WRONG_ANSWER = 'Answer not matching';
const NOT_DONE = 'Not done';

export const itemProblems = (item: ChecklistInstanceItem): string[] => {
  const flags = itemFlags(item);
  return [
    ...(flags.weakPhoto ? ['Photo not clear'] : []),
    ...(flags.notLive ? ['Not live'] : []),
    ...(flags.reusedPhoto || flags.oldPhoto ? ['Old photo'] : []),
    ...(flags.missingPhotos && !flags.notLive ? ['Missing photo'] : []),
    ...(flags.bad ? [WRONG_ANSWER] : []),
  ];
};

export const canRetakePhotoOnly = (item: ChecklistInstanceItem): boolean =>
  item.itemType !== 'AUDIT' && ((item.images ?? []).some((img) => (img.purpose ?? 'GENERAL') === 'GENERAL') || item.requiredImageCount > 0);

export interface PickDefaults {
  photoOnly: boolean;
  note: string;
}

export const pickDefaults = (item: Pick<CorrectionItem, 'problems' | 'canPhotoOnly'>): PickDefaults => ({
  photoOnly: item.canPhotoOnly && item.problems.some((p) => PHOTO_PROBLEMS.has(p)) && !item.problems.includes(WRONG_ANSWER) && !item.problems.includes(NOT_DONE),
  note: item.problems.filter((p) => p !== NOT_DONE).slice(0, 2).join('; '),
});

export const correctionPeople = (item: ChecklistInstanceItem): CorrectionPerson[] =>
  item.itemType !== 'AUDIT' ? [] : item.submissions.map((s) => ({
    id: s.id,
    name: `${s.userId?.firstName ?? ''} ${s.userId?.lastName ?? ''}`.trim() || 'Unknown person',
    missing: s.isNotApplicable ? [] : s.accessories.filter((a) => !a.checked).map((a) => a.name),
  }));

/** Who a team check goes back for until the reviewer chooses: whoever has something missing, or everyone when nobody does. */
export const peopleToFix = (people: readonly CorrectionPerson[], chosen: readonly string[] | undefined): CorrectionPerson[] => {
  if (chosen) return people.filter((p) => chosen.includes(p.id));
  const missing = people.filter((p) => p.missing.length > 0);
  return missing.length > 0 ? missing : [...people];
};

const PEOPLE_NOTE_MAX = 300;

/** Names who has to be checked again, with what they were missing, so the auditor knows it from the remark alone. */
export const peopleNote = (people: readonly CorrectionPerson[], total: number): string => {
  if (people.length === 0) return '';
  if (people.length === total && people.every((p) => p.missing.length === 0)) return 'Everyone';
  const named = people.map((p) => (p.missing.length > 0 ? `${p.name} (missing ${p.missing.join(', ')})` : p.name)).join('; ');
  return named.length <= PEOPLE_NOTE_MAX ? named : `${people.length} people`;
};

export const runCorrectionItems = (items: readonly ChecklistInstanceItem[]): CorrectionItem[] =>
  [...items].sort((a, b) => a.order - b.order).map((item) => ({
    id: item.id,
    label: item.label,
    photos: (item.images ?? []).filter((img) => (img.purpose ?? 'GENERAL') === 'GENERAL'),
    canPhotoOnly: canRetakePhotoOnly(item),
    problems: itemProblems(item),
    people: correctionPeople(item),
  }));

export const previewCorrectionItems = (items: readonly PreviewItem[]): CorrectionItem[] =>
  items.map((item) => {
    const photos: EvidenceImage[] = item.images.map((img) => ({
      id: img.id,
      url: img.url,
      originalFilename: img.originalFilename ?? null,
      mimeType: img.mimeType ?? 'image/jpeg',
      captureMethod: img.captureMethod ?? 'GALLERY',
      createdAt: img.createdAt ?? new Date(0).toISOString(),
      qualityFlags: img.qualityFlags ?? null,
      reviewStatus: img.reviewStatus,
      reviewReason: img.reviewReason ?? null,
    }));
    const clear = photos.filter((img) => !isFailedPhoto(img));
    const qualifying = item.requiresLivePhoto ? clear.filter((img) => img.captureMethod === 'LIVE').length : clear.length;
    const weak = photos.some((img) => isFailedPhoto(img) || qualityFlagsOf(img).length > 0);
    const notLive = !!item.requiresLivePhoto && photos.some((img) => img.captureMethod !== 'LIVE');
    return {
      id: item.id,
      label: item.label,
      photos,
      people: [],
      canPhotoOnly: photos.length > 0 || item.requiredImageCount > 0,
      problems: [
        ...(weak ? ['Photo not clear'] : []),
        ...(notLive ? ['Not live'] : []),
        ...(item.requiredImageCount > 0 && qualifying < item.requiredImageCount && !notLive ? ['Missing photo'] : []),
        ...(!item.isDone ? [NOT_DONE] : []),
      ],
    };
  });
