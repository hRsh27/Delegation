import { patchForTypeSwitch } from '../questionTypes/model';
import type { QuestionTypeEntry } from './builder/questionTypes';
import type { ChecklistItemType, ChecklistConditionalAction } from '../../../api/checklistDefinitions';

export type ItemDraft = {
  key: string;
  floor: string | null;
  section: string | null;
  sectionOwnerId: string | null;
  label: string;
  requiredImageCount: string;
  maxImageCount: string;
  requiresLivePhoto: boolean;
  referenceImageUrl: string;
  isCritical: boolean;
  allowNotApplicable: boolean;
  itemType: ChecklistItemType;
  auditUserIds: string[];
  /** Occupation names: everyone who has one is checked too. */
  auditOccupations: string[];
  /** People left out although they have one of those occupations. */
  auditLeftOut: string[];
  accessories: string[];
  accessoriesFemale: string[];
  accessoriesMale: string[];
  accessoriesByType: Record<string, string[]>;
  criticalAccessories: string[];
  accessoryPoints: Record<string, number>;
  auditPhotoOnlyOnMiss: boolean;
  numberEntryUnit: string;
  numberEntryMin: string;
  numberEntryMax: string;
  ratingScale: string;
  options: string[];
  gpsTargetLat: string;
  gpsTargetLng: string;
  gpsRadiusMeters: string;
  qrExpectedValue: string;
  cashExpectedAmount: string;
  acceptableAnswers: string[];
  acceptableMin: string;
  acceptableMax: string;
  yesActions: ChecklistConditionalAction[];
  noActions: ChecklistConditionalAction[];
};

export const emptyItemDraft = (): ItemDraft => ({
  key: crypto.randomUUID(),
  floor: null,
  section: null,
  sectionOwnerId: null,
  label: '',
  requiredImageCount: '0',
  maxImageCount: '',
  requiresLivePhoto: false,
  referenceImageUrl: '',
  isCritical: false,
  allowNotApplicable: true,
  itemType: 'STANDARD',
  auditUserIds: [],
  auditOccupations: [],
  auditLeftOut: [],
  accessories: [],
  accessoriesFemale: [],
  accessoriesMale: [],
  accessoriesByType: {},
  criticalAccessories: [],
  accessoryPoints: {},
  auditPhotoOnlyOnMiss: false,
  numberEntryUnit: '',
  numberEntryMin: '',
  numberEntryMax: '',
  ratingScale: '5',
  options: [],
  gpsTargetLat: '',
  gpsTargetLng: '',
  gpsRadiusMeters: '',
  qrExpectedValue: '',
  cashExpectedAmount: '',
  acceptableAnswers: [],
  acceptableMin: '',
  acceptableMax: '',
  yesActions: [],
  noActions: [],
});

export const patchForEntry = (draft: ItemDraft, entry: QuestionTypeEntry): Partial<ItemDraft> => {
  const itemType = entry.patch.itemType ?? 'STANDARD';
  const patch: Partial<ItemDraft> = { ...patchForTypeSwitch(draft, itemType), ...entry.patch };
  if (entry.id === 'CHECKBOX') Object.assign(patch, { maxImageCount: '', requiresLivePhoto: false });
  return patch;
};
