import { memo, useContext, useId, useRef, useState } from 'react';
import { Ban, Camera, Check, CheckCheck, ImageUp, MessageSquarePlus, RotateCcw, TriangleAlert, Users, X } from 'lucide-react';
import { Button, ChecklistProgressBar, Textarea } from '../../../components';
import { Badge } from '../../../components/ui/badge';
import { Modal } from '../../../components/modal';
import { cn } from '@/lib/utils';
import {
  useSetChecklistInstanceItemSubmissionDoneMutation,
  useUpdateChecklistInstanceItemSubmissionAccessoriesMutation,
  useSetChecklistInstanceItemSubmissionDressTypeMutation,
  useUpdateChecklistInstanceItemSubmissionRemarksMutation,
  useUploadChecklistInstanceItemSubmissionImagesMutation,
  useDeleteChecklistInstanceItemSubmissionImageMutation,
  useStoresQuery,
} from '../hook';
import { ChecklistItemCardHeader } from './ChecklistItemCardHeader';
import { ItemCardShell } from './ItemCardShell';
import { ItemError } from './ItemError';
import { EvidenceThumb } from './EvidenceThumb';
import { PersonProof, ProofAttached } from './PersonProof';
import { PhotoThumbs } from '../../verification/PhotoThumbs';
import { UploadingHint } from './CaptureButton';
import { usePhotosRemovable } from './PhotoRemovalContext';
import { MAX_LIVE_PHOTOS } from './cameraSupport';
import { AuditAvatar, AuditPeopleList, AuditPersonPicker, AuditStatusChip } from './ChecklistAuditPeople';
import { owesPhoto, personPhotos } from '../teamCheckPhotos';
import { auditStatus, dressTypeChoices, peopleLeftText, uniformLabel, type AuditPerson } from './ChecklistAuditHelpers';
import { AuditCaptureButton, AuditDressTypePicker, AuditStepHeader, AuditTickRow, AuditUniformChip, CriticalMark } from './ChecklistAuditTicks';
import { useStepSlide } from '@/lib/useStepSlide';
import { useLatestStep } from '@/lib/useUndoHistory';
import { useCanReopen } from './useCanReopen';
import { useSavedDraft } from './useSavedDraft';
import { AuditRunContext } from './itemNumber';
import { CheckGroupContext } from './fill/checkGroups';
import { formatDateTime } from '../checklistDisplay';
import { AUDIT_PASS_PCT, accessoryPoints, auditItemScore, auditMissedCritical, auditPasses, auditPct, hasCustomPoints, missedCriticalItems, personAuditScore } from '../auditScore';
import { SmoothShow } from '../../../components/smoothRows';
import { NoticeBanner } from '../../../components/noticeBanner';
import type {
  ChecklistInstanceItem,
  ChecklistInstanceItemSubmission,
  ChecklistInstanceItemSubmissionAccessory,
} from '../../../api/checklistInstances';
import type { CaptureMethod } from '../../../api/ticket';

interface ChecklistInstanceItemAuditCardProps {
  item:           ChecklistInstanceItem;
  instanceId:     string;
  canWork:        boolean;
  currentUserId?: string;
  isLocked:       boolean;
}

const personName = (submission: ChecklistInstanceItemSubmission) => {
  const name = `${submission.userId?.firstName ?? ''} ${submission.userId?.lastName ?? ''}`.trim() || 'Unknown person';
  return submission.userId?.isActive === false ? `${name} (left)` : name;
};

const firstName = (submission: ChecklistInstanceItemSubmission) => submission.userId?.firstName?.trim() || 'person';

const TOP_BAR_PX = 70;
const SIDE_BUTTON = 'flex-1 sm:flex-none h-11 sm:h-9 pointer-coarse:h-11 text-text-secondary';

export const ChecklistInstanceItemAuditCard = memo(function ChecklistInstanceItemAuditCard({ item, instanceId, canWork, currentUserId, isLocked }: ChecklistInstanceItemAuditCardProps) {
  const peopleLabelId = useId();
  const { data: stores } = useStoresQuery();
  const storeName = (id: string | null) => (id ? stores?.find(s => s.id === id)?.name ?? null : null);

  const shownPeople = useContext(CheckGroupContext);
  const handedIn = !usePhotosRemovable();
  const everyone = item.submissions ?? [];
  const submissions = shownPeople ? everyone.filter(s => shownPeople.has(s.id)) : everyone;
  const submittedCount = submissions.filter(s => s.isDone).length;
  const interactive = canWork && !isLocked;

  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const own = submissions.find(s => s.userId?.id === currentUserId && !s.isDone);
    return (own ?? submissions.find(s => !s.isDone) ?? submissions.find(s => owesPhoto(item, s)) ?? submissions[0])?.id ?? null;
  });
  // Undo and Redo open the person they changed.
  const step = useLatestStep();
  const [seenStep, setSeenStep] = useState(step);
  if (step !== seenStep) {
    setSeenStep(step);
    if (step?.partId && submissions.some(s => s.id === step.partId)) setSelectedId(step.partId);
  }
  const selected = submissions.find(s => s.id === selectedId) ?? submissions[0] ?? null;

  const findNextPending = (fromId: string) => {
    const at = submissions.findIndex(s => s.id === fromId);
    const after = [...submissions.slice(at + 1), ...submissions.slice(0, at)];
    return after.find(s => !s.isDone) ?? after.find(s => owesPhoto(item, s));
  };

  const detailRef = useRef<HTMLDivElement>(null);
  const { stageRef, stepRef, keepStep } = useStepSlide(selected ? submissions.indexOf(selected) : 0, () => {
    const el = detailRef.current;
    if (el && el.getBoundingClientRect().top < TOP_BAR_PX + parseFloat(getComputedStyle(el).scrollMarginTop)) el.scrollIntoView({ block: 'start' });
  });
  const showPerson = (id: string) => {
    if (id === selected?.id) return;
    keepStep();
    setSelectedId(id);
  };
  const goToNextPending = (fromId: string) => {
    const next = findNextPending(fromId);
    if (next) showPerson(next.id);
  };
  const people: AuditPerson[] = submissions.map(s => ({
    id:     s.id,
    name:   personName(s),
    isMe:   !!currentUserId && s.userId?.id === currentUserId,
    store:  storeName(s.userId?.storeId ?? null),
    occupation: s.userId?.occupation ?? null,
    status: auditStatus(item, s),
    dressType: uniformLabel(s),
    score: personAuditScore(s),
    missedCritical: missedCriticalItems(s).length > 0,
    ticked: s.accessories.filter(a => a.checked).length,
    total: s.accessories.length,
  }));
  const itemScore = auditItemScore(submissions);
  const showPoints = hasCustomPoints(submissions);
  const itemMissedCritical = auditMissedCritical(submissions);
  // While it is being filled only a fail stands out. Whoever reviews it sees everyone with something missing.
  const flagged = submissions
    .map((s) => ({ s, score: personAuditScore(s), critical: missedCriticalItems(s) }))
    .filter((p): p is { s: ChecklistInstanceItemSubmission; score: number; critical: string[] } => p.score !== null && (handedIn ? p.s.accessories.some((a) => !a.checked) : !auditPasses(p.score, p.critical.length > 0)))
    .sort((a, b) => b.critical.length - a.critical.length);
  const criticalCount = flagged.filter((p) => p.critical.length > 0).length;

  return (
    <ItemCardShell isLocked={isLocked} className="gap-4">
      <ChecklistItemCardHeader
        item={item}
        interactive={false}
        subtitle={submissions.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <AuditProgress done={submittedCount} total={submissions.length} />
            {itemScore !== null && <AuditScoreBadge score={itemScore} missedCritical={itemMissedCritical} />}
          </div>
        )}
      />

      {flagged.length > 0 && (
        <NoticeBanner tone="danger" icon={TriangleAlert}>
          <p className="font-semibold">
            {criticalCount > 0
              ? `${criticalCount === 1 ? '1 person' : `${criticalCount} people`} missed a critical item${flagged.length > criticalCount ? `, ${flagged.length - criticalCount} more ${handedIn ? 'with something missing' : `below the ${AUDIT_PASS_PCT}% pass line`}` : ''}`
              : handedIn
                ? `${flagged.length === 1 ? '1 person has' : `${flagged.length} people have`} something missing`
                : `${flagged.length === 1 ? '1 person is' : `${flagged.length} people are`} below the ${AUDIT_PASS_PCT}% pass line`}
          </p>
          <ul className="flex flex-col gap-1 pt-1">
            {flagged.map(({ s, score, critical }) => {
              const missing = s.accessories.filter((a) => !a.checked && !a.isCritical).map((a) => (showPoints ? `${a.name} (${accessoryPoints(a)} ${accessoryPoints(a) === 1 ? 'pt' : 'pts'})` : a.name));
              return (
                <li key={s.id} className="flex flex-col items-start gap-1.5">
                  <button
                    type="button"
                    onClick={() => showPerson(s.id)}
                    className="min-h-11 sm:min-h-8 pointer-coarse:min-h-11 text-left underline-offset-2 hover:underline cursor-pointer outline-none rounded-sm focus-visible:ring-2 focus-visible:ring-danger/40"
                  >
                    <span className="font-semibold">{personName(s)}, {auditPct(score)}%</span>
                    {critical.length > 0 && <span>. Critical missed: {critical.join(', ')}</span>}
                    {missing.length > 0 && <span>. {critical.length > 0 ? 'Also missing' : 'Missing'}: {missing.join(', ')}</span>}
                    {handedIn && <span className="block text-text-secondary">{s.remarks?.trim() ? `Exception or remark: ${s.remarks.trim()}` : 'No exception or remark given'}</span>}
                    {handedIn && <ProofAttached submission={s} />}
                  </button>
                  {handedIn && !!s.proofs?.length && (
                    <PhotoThumbs files={s.proofs.map(({ id, url, mimeType, originalFilename }) => ({ id, url, mimeType, name: originalFilename }))} label={`Proof for ${personName(s)}`} />
                  )}
                </li>
              );
            })}
          </ul>
          {handedIn && flagged.some(({ s }) => !!s.proofs?.length && !s.excused) && (
            <p className="pt-1 font-semibold">Approving this accepts the proof, and those people lose no marks. If a proof is not good enough, send it back.</p>
          )}
        </NoticeBanner>
      )}

      {submissions.length === 0 ? (
        <p className="text-sm text-text-muted">
          Nobody to check yet. Add people under "Who gets checked?" in the checklist builder.
        </p>
      ) : (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-x-5 lg:items-start">
          {people.length > 1 && (
            <div className="lg:hidden">
              <AuditPersonPicker people={people} selectedId={selected?.id ?? null} onSelect={showPerson} />
            </div>
          )}
          <div
            role="group"
            aria-labelledby={peopleLabelId}
            className="hidden lg:flex lg:flex-col lg:gap-2 lg:sticky lg:top-28 lg:max-h-[calc(100dvh_-_10rem)]"
          >
            <div className="flex items-start gap-2">
              <Users size={16} className="mt-0.5 shrink-0 text-text-muted" aria-hidden />
              <div className="flex min-w-0 flex-col">
                <p id={peopleLabelId} className="t-card font-display font-semibold text-text">{submittedCount < people.length ? 'People to check' : 'People checked'}</p>
                <p className="t-meta text-text-muted tabular-nums">{peopleLeftText(people)}</p>
              </div>
            </div>
            <AuditPeopleList people={people} selectedId={selected?.id ?? null} onSelect={showPerson} />
          </div>

          <div ref={detailRef} className="min-w-0 scroll-mt-38 lg:scroll-mt-28 lg:pl-5 lg:border-l lg:border-border/60">
            {/* As wide as the card, so a person slides in from its edge. */}
            <div ref={stageRef} className="relative -mx-3.5 sm:-mx-4 lg:mx-0">
              <div ref={stepRef} className="px-3.5 sm:px-4 lg:px-0">
                {selected && (
                  <SubmissionPanel
                    key={selected.id}
                    item={item}
                    submission={selected}
                    instanceId={instanceId}
                    storeName={storeName(selected.userId?.storeId ?? null)}
                    isMe={!!currentUserId && selected.userId?.id === currentUserId}
                    interactive={interactive}
                    namedAbove={people.length > 1}
                    onSubmitted={goToNextPending}
                    onNext={findNextPending(selected.id) ? () => goToNextPending(selected.id) : undefined}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </ItemCardShell>
  );
});

const AuditScoreBadge = ({ score, missedCritical }: { score: number; missedCritical: boolean }) => {
  // An audit already shows the percentage at the right of the question.
  const marked = useContext(AuditRunContext);
  const pass = auditPasses(score, missedCritical);
  return (
    <Badge
      variant={pass ? 'success' : 'destructive'}
      title={`Average of each checked person's ticked items. Pass is ${AUDIT_PASS_PCT}% or more, and nobody may miss a critical item.`}
    >
      {!marked && `${auditPct(score)}%, `}{pass ? 'Pass' : missedCritical ? 'Fail, critical item missed' : 'Fail'}
    </Badge>
  );
};

const AuditProgress = ({ done, total }: { done: number; total: number }) => (
  <div className="flex items-center gap-2">
    <ChecklistProgressBar done={done} total={total} bare thin className="w-24 shrink-0 sm:w-40" />
    <span className="t-meta text-text-muted tabular-nums whitespace-nowrap">{done} of {total} checked</span>
  </div>
);

export const AccessoryTile = ({ name, checked, missing, interactive, onToggle, critical = false }: {
  name: string; checked: boolean; missing: boolean; interactive: boolean; onToggle: () => void; critical?: boolean;
}) => {
  const className = cn(
    'inline-flex items-center gap-2 h-11 sm:h-9 pointer-coarse:h-11 pl-2.5 pr-3.5 rounded-full border t-meta font-medium select-none',
    'transition-[background-color,border-color,color,transform,scale] duration-150 ease-out [-webkit-tap-highlight-color:transparent]',
    checked
      ? 'border-success/50 bg-success/10 dark:bg-success/15 text-text'
      : missing
        ? 'border-danger/30 bg-surface text-text-secondary'
        : 'border-border/60 bg-surface text-text-secondary',
    interactive && 'cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40 active:scale-[0.985]',
    interactive && !checked && 'hover:border-border-hover hover:bg-surface-hover',
  );
  const box = (
    <span
      aria-hidden
      className={cn(
        'flex items-center justify-center size-4.5 rounded-sm border shrink-0 transition-colors duration-150',
        checked ? 'bg-success border-success text-white' : missing ? 'border-danger/40 text-danger' : 'border-border-hover bg-surface',
      )}
    >
      {missing ? (
        <X size={12} strokeWidth={3} />
      ) : (
        <Check
          size={12}
          strokeWidth={3.25}
          className={cn('transition-transform duration-150 ease-out motion-reduce:transition-none', checked ? 'scale-100' : 'scale-0')}
        />
      )}
    </span>
  );

  if (!interactive) {
    return (
      <span className={className}>
        {box}
        {name}
        {critical && <CriticalMark compact />}
        <span className="sr-only">{checked ? ', has it' : missing ? ', missing' : ', not checked yet'}{critical ? ', critical item' : ''}</span>
      </span>
    );
  }
  return (
    <button type="button" aria-pressed={checked} onClick={onToggle} className={className}>
      {box}
      {name}
      {critical && <CriticalMark compact />}
    </button>
  );
};

interface SubmissionPanelProps {
  item:        ChecklistInstanceItem;
  submission:  ChecklistInstanceItemSubmission;
  instanceId:  string;
  storeName:   string | null;
  isMe:        boolean;
  interactive: boolean;
  /** Below lg the person switcher already shows who this is. */
  namedAbove:  boolean;
  onSubmitted: (submissionId: string) => void;
  onNext?:     () => void;
}

const SubmissionPanel = ({ item, submission, instanceId, storeName, isMe, interactive, namedAbove, onSubmitted, onNext }: SubmissionPanelProps) => {
  const setDone = useSetChecklistInstanceItemSubmissionDoneMutation(instanceId);
  const updateAccessories = useUpdateChecklistInstanceItemSubmissionAccessoriesMutation(instanceId);
  const updateRemarks = useUpdateChecklistInstanceItemSubmissionRemarksMutation(instanceId);
  const setDressType = useSetChecklistInstanceItemSubmissionDressTypeMutation(instanceId);
  const uploadImages = useUploadChecklistInstanceItemSubmissionImagesMutation(instanceId);
  const uploadProof = useUploadChecklistInstanceItemSubmissionImagesMutation(instanceId);
  const deleteImage = useDeleteChecklistInstanceItemSubmissionImageMutation(instanceId);
  const canReopen = useCanReopen();

  const savedRemarks = submission.remarks ?? '';
  const [remarksDraft, setRemarksDraft] = useSavedDraft(savedRemarks);
  const remarksDirty = remarksDraft !== savedRemarks;
  const [remarksOpen, setRemarksOpen] = useState(!!savedRemarks);
  const photoStepRef = useRef<HTMLDivElement>(null);
  const isNa = submission.isNotApplicable;
  const [naOpen, setNaOpen] = useState(false);
  const [naReason, setNaReason] = useState('');
  const naReasonOptional = item.naCommentRequired === false;
  const { accessories } = submission;

  const name = personName(submission);
  const place = [submission.userId?.occupation, storeName].filter(Boolean).join(' · ');
  const uniform = uniformLabel(submission);
  const status = auditStatus(item, submission);
  const editable = interactive && !submission.isDone;
  const images = submission.images ?? [];
  const typeChoices = dressTypeChoices(item.dressTypeOptions, submission.userId?.gender);
  const typeId = submission.dressType?.id ?? null;
  const typeSwapping = setDressType.isPending;
  const showTypePicker = editable && !submission.isNotApplicable && typeChoices.length > 0;
  const typeShownInPicker = showTypePicker && (typeId === null || typeChoices.some(o => o.id === typeId));
  const checkedCount = accessories.filter(a => a.checked).length;
  const allChecked = checkedCount === accessories.length;
  const { waived: photoWaived, required: requiredPhotos, have: qualifying, left: photosNeeded } = personPhotos(item, { accessories, images });
  // A checked person's photo can still come later, until the run is sent in.
  const notHandedIn = usePhotosRemovable();
  const canAddPhotos = interactive && !isNa && (!submission.isDone || notHandedIn);
  const showItemPoints = accessories.some(a => accessoryPoints(a) !== 1);

  // As many side by side as fit the card without squeezing a name; points and critical marks need more width.
  const shortTicks = !showItemPoints && !accessories.some(a => a.isCritical);
  const photoStep = accessories.length > 0 ? 2 : 1;

  const saveAccessories = (next: ChecklistInstanceItemSubmissionAccessory[]) => {
    updateAccessories.mutate({ id: submission.id, accessories: next });
    // Everything ticked: bring the photo step into view.
    if (next.every(a => a.checked)) {
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      photoStepRef.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
    }
  };
  const pickDressType = (dressTypeId: string | null) => {
    if (!editable || typeSwapping) return;
    setDressType.mutate({ id: submission.id, dressTypeId });
  };
  const toggleAccessory = (accessoryName: string) => {
    if (!editable || typeSwapping) return;
    saveAccessories(accessories.map(a => (a.name === accessoryName ? { ...a, checked: !a.checked } : a)));
  };
  const tickAll = () => {
    if (!editable) return;
    saveAccessories(accessories.map(a => ({ ...a, checked: true })));
  };

  const handleFiles = (files: FileList | null, captureMethod: CaptureMethod) => {
    if (!files || !files.length) return;
    uploadImages.mutate({ submissionId: submission.id, files: Array.from(files), captureMethod });
  };

  const handleProof = (files: FileList | null, captureMethod: CaptureMethod) => {
    if (!files || !files.length) return;
    uploadProof.mutate({ submissionId: submission.id, files: Array.from(files), captureMethod, purpose: 'PROOF' });
  };

  const saveRemarks = () => updateRemarks.mutate({ id: submission.id, remarks: remarksDraft.trim() || null });

  const submitting = setDone.isPending || updateRemarks.isPending;
  const handleSubmit = async () => {
    if (remarksDirty) {
      try {
        await updateRemarks.mutateAsync({ id: submission.id, remarks: remarksDraft.trim() || null });
      } catch {
        return;
      }
    }
    setDone.mutate({ id: submission.id, isDone: true }, { onSuccess: () => onSubmitted(submission.id) });
  };

  const openNa = () => {
    setNaReason(remarksDraft.trim());
    setNaOpen(true);
  };
  const markNotApplicable = () => {
    const reason = naReason.trim();
    if (!reason && !naReasonOptional) return;
    setDone.mutate(
      { id: submission.id, isDone: true, notApplicable: true, remarks: reason || undefined },
      { onSuccess: () => { setNaOpen(false); onSubmitted(submission.id); } },
    );
  };

  const error = uploadImages.error ?? uploadProof.error ?? setDone.error ?? updateRemarks.error;
  const errorText = error ? (error instanceof Error ? error.message : "Couldn't save that. Try again.") : null;

  const goesForApproval = useContext(AuditRunContext);
  const missingNames = checkedCount > 0 && !isNa ? accessories.filter(a => !a.checked).map(a => a.name) : [];
  const proof = !isNa && !allChecked && (
    <PersonProof
      submission={submission}
      name={firstName(submission)}
      editable={canAddPhotos}
      uploading={uploadProof.isPending}
      progress={uploadProof.progress}
      deleting={deleteImage.isPending}
      onFiles={handleProof}
      onDelete={deleteImage.mutate}
    />
  );
  const showPhotos = canAddPhotos || images.length > 0 || photoWaived;
  const helper = accessories.length > 0 && checkedCount === 0 ? 'Nothing ticked yet.' : null;

  // Rests on the bar at the bottom of the screen, tucked under its top edge so nothing shows between the two.
  // A tablet's bar is taller and has room to spare, so there it stays under the photo.
  const actionBar = 'sticky z-10 bottom-[calc(3.75rem+var(--nav-gap))] [:root[data-keyboard=open]_&]:bottom-0 sm:static flex flex-col gap-2 bg-surface -mx-3.5 px-3.5 sm:-mx-4 sm:px-4 lg:mx-0 lg:px-0 pt-3 pb-5 sm:pb-3 border-t border-border/60 lg:border-t-0 lg:py-0';

  return (
    <section
      aria-label={`Check for ${name}`}
      className="flex flex-col gap-4"
    >
      <div className={cn('flex items-center gap-3', namedAbove ? 'lg:min-h-11' : 'min-h-11')}>
        <span className={cn('flex', namedAbove && 'max-lg:hidden')}><AuditAvatar person={{ name, status, ticked: checkedCount, total: accessories.length }} /></span>
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <p className={cn('t-card font-display font-semibold leading-snug text-text break-words', namedAbove && 'max-lg:hidden')}>
            {name}{isMe && <span className="font-medium text-text-muted"> (You)</span>}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {uniform && !typeShownInPicker && <AuditUniformChip label={uniform} />}
            {place && <span className="t-meta text-text-muted line-clamp-2 leading-snug">{place}</span>}
            {submission.isDone && isNa ? (
              <Badge variant="neutral">
                <Ban strokeWidth={2.5} aria-hidden />
                Not applicable
              </Badge>
            ) : status === 'photo' ? (
              <AuditStatusChip status={status} />
            ) : submission.isDone ? (
              <Badge variant="success" className="tabular-nums">
                <Check strokeWidth={3} aria-hidden />
                Submitted{submission.completedAt ? ` ${formatDateTime(submission.completedAt)}` : ''}
              </Badge>
            ) : !interactive ? (
              <Badge variant="neutral">Pending</Badge>
            ) : (
              <AuditStatusChip status={status} />
            )}
          </div>
        </div>
      </div>

      {showTypePicker && (
        <AuditDressTypePicker
          options={typeChoices}
          currentId={typeId}
          pendingId={setDressType.variables?.dressTypeId ?? null}
          pending={typeSwapping}
          disabled={updateAccessories.isPending}
          warn={checkedCount > 0 || images.length > 0}
          onPick={pickDressType}
        />
      )}

      {accessories.length > 0 && !isNa && (
        <div className={cn('flex flex-col gap-2 transition-opacity duration-150', typeSwapping && 'opacity-50 pointer-events-none')} aria-busy={typeSwapping}>
          <AuditStepHeader
            step={1}
            done={submission.isDone || allChecked}
            label={editable ? 'Tick what they have' : 'What they have'}
            meta={`${checkedCount} of ${accessories.length}`}
            action={editable && !allChecked && (
              <Button
                variant="ghost"
                size="sm"
                onClick={tickAll}
                className="text-primary-600 dark:text-primary-300 hover:text-primary-700 dark:hover:text-primary-200 hover:bg-primary-500/10"
              >
                <CheckCheck size={16} aria-hidden />
                Select all
              </Button>
            )}
          />
          <ul role="group" aria-label={`What ${name} has`} className={cn('grid gap-2', shortTicks ? 'grid-cols-[repeat(auto-fill,minmax(min(100%,9rem),1fr))] sm:grid-cols-[repeat(auto-fill,minmax(12rem,1fr))]' : 'grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]')}>
            {accessories.map(a => (
              <li key={a.name} className="flex">
                <AuditTickRow
                  name={a.name}
                  checked={a.checked}
                  missing={submission.isDone && !a.checked}
                  interactive={editable}
                  onToggle={() => toggleAccessory(a.name)}
                  critical={!!a.isCritical}
                  points={showItemPoints ? accessoryPoints(a) : null}
                />
              </li>
            ))}
          </ul>
        </div>
      )}

      {editable && (
        <SmoothShow show={missingNames.length > 0 || remarksOpen || (submission.proofs?.length ?? 0) > 0}>
          <div className="flex max-w-2xl flex-col gap-2">
            {missingNames.length > 0 && (
              <div className="flex flex-col gap-0.5">
                <p className="t-card font-semibold leading-snug text-text break-words">Missing: {missingNames.join(', ')}</p>
                {goesForApproval && <p className="t-meta text-text-muted">This goes for approval.</p>}
              </div>
            )}
            <Textarea
              id={`remarks-${submission.id}`}
              label={missingNames.length > 0 ? 'Exception or remark (optional)' : `Remarks for ${name}`}
              labelClassName={missingNames.length > 0 ? 't-meta' : 'sr-only'}
              autoFocus={remarksOpen && !savedRemarks}
              value={remarksDraft}
              onChange={e => setRemarksDraft(e.target.value)}
              onBlur={() => {
                if (remarksDirty && !updateRemarks.isPending && !setDone.isPending) saveRemarks();
                if (!remarksDraft.trim()) setRemarksOpen(false);
              }}
              placeholder={missingNames.length > 0 ? `Is ${firstName(submission)} allowed this? Write why.` : 'Note anything out of place'}
              rows={2}
              className="min-h-0 px-3 py-2.5 rounded-lg text-base resize-none"
            />
            {proof}
          </div>
        </SmoothShow>
      )}

      {showPhotos && !isNa && (
        <div ref={photoStepRef} className="flex flex-col gap-2 max-w-2xl scroll-mb-48 lg:scroll-mb-24">
          <AuditStepHeader
            step={photoStep}
            done={photosNeeded === 0}
            label={canAddPhotos && photosNeeded > 0 ? 'Add a photo' : 'Photo'}
            meta={photoWaived ? 'Not needed, everything is there' : `${qualifying} of ${requiredPhotos}${item.requiresLivePhoto ? ', live only' : ''}`}
          />
          {images.length > 0 && (
            <ul className="grid grid-cols-3 sm:grid-cols-4 gap-x-3 gap-y-4 pt-1">
              {images.map(img => (
                <li key={img.id} className="flex justify-center">
                  <EvidenceThumb
                    image={img}
                    siblings={images}
                    fallbackAlt={`Photo of ${name}`}
                    onDelete={canAddPhotos ? deleteImage.mutate : undefined}
                    deleting={deleteImage.isPending}
                  />
                </li>
              ))}
            </ul>
          )}
          {canAddPhotos && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <AuditCaptureButton icon={Camera} label="Take photo" live burst solid={photosNeeded > 0 && (checkedCount > 0 || accessories.length === 0)} limit={Math.max(0, Math.min(item.maxImageCount ?? MAX_LIVE_PHOTOS, MAX_LIVE_PHOTOS) - images.length)} accept="image/*" onFiles={handleFiles} />
                {!item.requiresLivePhoto && (
                  <AuditCaptureButton icon={ImageUp} label="Gallery" live={false} accept="image/*" onFiles={handleFiles} />
                )}
              </div>
              {uploadImages.isPending && <UploadingHint progress={uploadImages.progress} />}
              {!editable && <ItemError error={errorText} fallback="Couldn't save that. Try again." />}
            </div>
          )}
        </div>
      )}

      {editable ? (
        <div className="flex max-w-2xl flex-wrap items-center gap-2">
          {!remarksOpen && missingNames.length === 0 && (
            <Button variant="outline" onClick={() => setRemarksOpen(true)} disabled={submitting} className={SIDE_BUTTON}>
              <MessageSquarePlus size={16} aria-hidden />
              Add remark
            </Button>
          )}
          <Button variant="outline" onClick={openNa} disabled={submitting} className={SIDE_BUTTON}>
            <Ban size={16} aria-hidden />
            Absent today
          </Button>
        </div>
      ) : submission.remarks ? (
        <div className="flex flex-col gap-1 max-w-2xl">
          <p className="t-meta font-semibold text-text-secondary">{isNa ? 'Reason' : 'Remarks'}</p>
          <p className="t-card text-text-secondary whitespace-pre-wrap break-words">{submission.remarks}</p>
        </div>
      ) : null}
      {!editable && proof && <div className="max-w-2xl empty:hidden">{proof}</div>}

      {editable && (
        // Before the first tick there is nothing to submit, so the list gets the whole screen.
        <div className={cn(actionBar, helper && 'static')}>
          <ItemError error={errorText} fallback="Couldn't save that. Try again." />
          <p className="t-meta text-text-muted text-center sm:text-right empty:hidden" aria-live="polite">{helper}</p>
          <div className="flex sm:justify-end">
            <Button
              variant={photosNeeded > 0 ? 'outline' : 'primary'}
              onClick={handleSubmit}
              isLoading={submitting}
              className="w-full sm:w-auto sm:min-w-44 h-12 sm:h-10 pointer-coarse:h-12 text-sm"
            >
              Submit {firstName(submission)}{photosNeeded > 0 && ', photo later'}
            </Button>
          </div>
        </div>
      )}

      {submission.isDone && (onNext || (interactive && canReopen)) && (
        // While a photo is still needed, or someone is reviewing it, the bar scrolls away and covers nothing.
        <div className={cn(actionBar, (status === 'photo' || !notHandedIn) && 'static')}>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            {interactive && canReopen && (
              <Button
                variant="outline"
                onClick={() => setDone.mutate({ id: submission.id, isDone: false })}
                isLoading={setDone.isPending}
                className="w-full sm:w-auto h-12 sm:h-10 pointer-coarse:h-12"
              >
                {!setDone.isPending && <RotateCcw size={16} aria-hidden />}
                Reopen
              </Button>
            )}
            {onNext && (
              <Button variant="primary" onClick={onNext} className="w-full sm:w-auto sm:min-w-44 h-12 sm:h-10 pointer-coarse:h-12 text-sm">
                Next person
              </Button>
            )}
          </div>
        </div>
      )}

      <Modal
        open={naOpen}
        onClose={() => setNaOpen(false)}
        size="sm"
        title="Mark as not applicable"
        description={name}
        footer={(
          <>
            <Button variant="outline" onClick={() => setNaOpen(false)}>Cancel</Button>
            <Button onClick={markNotApplicable} disabled={!naReasonOptional && !naReason.trim()} isLoading={setDone.isPending}>Mark not applicable</Button>
          </>
        )}
      >
        <div className="flex flex-col gap-1.5">
          <Textarea
            id={`na-reason-${submission.id}`}
            label={`${naReasonOptional ? 'Optional. ' : ''}Say why they can't be checked today. They count as done and the reviewer sees your reason.`}
            labelClassName="font-medium"
            autoFocus
            value={naReason}
            onChange={e => setNaReason(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="e.g. On leave today"
            className="min-h-0 resize-none"
          />
          <ItemError error={errorText} fallback="Couldn't save that. Try again." />
        </div>
      </Modal>
    </section>
  );
};
