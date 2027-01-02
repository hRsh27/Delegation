import { AUDIT_PASS_PCT, auditItemScore, auditMissedCritical, auditPct } from '../../checklist/auditScore';
import { acceptedText } from '../../checklist/checklistCompliance';
import { itemFlags, type ItemFlags } from '../../checklist/instance/reviewFlags';
import { correctionPeople, peopleNote } from '../correctionItems';
import { shortAnswer } from '../shortAnswer';
import type { ThumbFile } from '../PhotoThumbs';
import type { ChecklistInstanceItem } from '../../../api/checklistInstances';

export interface AnswerLine {
  id: string;
  question: string;
  /** Something a reviewer should look at before approving. */
  problem: boolean;
  /** The answer, and for a problem what is wrong with it: "No. Answer should be Yes." */
  text: string;
  photos: ThumbFile[];
  /** What the person wrote beside the answer. */
  note: string | null;
  noteFrom: string;
}

const auditReason = (item: ChecklistInstanceItem): string => {
  const people = correctionPeople(item);
  const missing = peopleNote(people.filter((p) => p.missing.length > 0), people.length);
  const score = auditItemScore(item.submissions);
  const reason = auditMissedCritical(item.submissions)
    ? 'A must-have item was missed.'
    : `Scored ${auditPct(score ?? 0)}%, and ${AUDIT_PASS_PCT}% is needed.`;
  return [reason, missing && `${missing}.`].filter(Boolean).join(' ');
};

const photoReason = (flags: ItemFlags): string | null => {
  if (flags.notLive) return 'Photo was not taken live.';
  if (flags.missingPhotos) return 'Photo is missing.';
  if (flags.reusedPhoto) return 'Photo was used before.';
  if (flags.oldPhoto) return 'Photo is an old one.';
  return flags.weakPhoto ? 'Photo is not clear.' : null;
};

const problemText = (item: ChecklistInstanceItem, flags: ItemFlags): string => {
  if (flags.bad && item.itemType === 'AUDIT') return auditReason(item);
  return [
    (flags.bad || flags.sentBack) && `${shortAnswer(item)}.`,
    flags.bad && `Answer should be ${acceptedText(item)}.`,
    photoReason(flags),
    flags.sentBack && 'Sent back before.',
  ].filter(Boolean).join(' ');
};

/** People with something missing and a prescription or other proof of why. Approving accepts it. */
const peopleWithProof = (item: ChecklistInstanceItem) =>
  (item.submissions ?? []).filter((person) => !person.isNotApplicable && (person.proofs?.length ?? 0) > 0 && person.accessories.some((a) => !a.checked));

const proofText = (item: ChecklistInstanceItem): string => {
  const names = peopleWithProof(item).map((person) => person.userId?.firstName ?? 'someone');
  return names.length ? `Proof attached for ${names.join(', ')}. Approving accepts it.` : '';
};

const photosOf = (item: ChecklistInstanceItem): ThumbFile[] => [
  ...peopleWithProof(item).flatMap((person) => (person.proofs ?? []).map(({ id, url, mimeType }) => ({ id, url, mimeType, name: `Proof for ${person.userId?.firstName ?? 'someone'}` }))),
  ...[...(item.images ?? []), ...(item.submissions ?? []).flatMap((person) => person.images ?? [])]
    .map(({ id, url, mimeType, originalFilename, captureMethod }) => ({ id, url, mimeType, name: originalFilename, captureMethod })),
];

export const answerLine = (item: ChecklistInstanceItem): AnswerLine => {
  const flags = itemFlags(item);
  const answer = flags.needsLook ? problemText(item, flags) : flags.waived ? `${shortAnswer(item)}, and it does not count` : shortAnswer(item);
  return {
    id: item.id,
    question: item.label,
    problem: flags.needsLook,
    text: [answer, proofText(item)].filter(Boolean).join(' '),
    photos: photosOf(item),
    note: [item.conditionalReasonValue, item.remarks].filter(Boolean).join('\n') || null,
    noteFrom: item.completedByName?.split(' ')[0] ?? 'the team',
  };
};

export const answerLines = (items: readonly ChecklistInstanceItem[]): AnswerLine[] =>
  [...items].sort((a, b) => a.order - b.order).map(answerLine);
