import { db } from '../../config/db.js';
import { users } from '../../db/schema/core.js';
import { eq, and, inArray, ne, notInArray } from 'drizzle-orm';
import { coordinatorReviewerIds, isCoordinatorRun } from '../checklistInstances/checklistCoordinatorRun.js';
import { headDepartmentIdsOf } from '../checklistInstances/checklistHeadDepartments.js';
import { checklistInstances } from '../../db/schema/index.js';
import { runNoun } from '../checklistInstances/runNoun.js';
import { notifyMany, formatWaiting, type VerifiableChecklistInstance } from './notificationCore.js';
import type { ChecklistExhibitionReset } from '../../db/schema/checklistDefinition.js';

/** "Checklist" or "Audit", for the title of a notice about a run. */
const runTitleOf = async (instance: { _id: string }): Promise<'Checklist' | 'Audit'> => {
  const [run] = await db.select({ scoringMode: checklistInstances.scoringMode }).from(checklistInstances).where(eq(checklistInstances.id, instance._id)).limit(1);
  return run && runNoun(run) === 'audit' ? 'Audit' : 'Checklist';
};

export const notifyChecklistPendingVerification = async (instance: VerifiableChecklistInstance) => {
  let recipientIds: string[];
  if (await isCoordinatorRun(instance._id.toString())) {
    recipientIds = await coordinatorReviewerIds((instance.assigneeIds ?? []).map((id) => id.toString()));
  } else {
    if (!instance.storeId) return [];
    const pcs = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.role, 'PC'), eq(users.storeId, instance.storeId.toString()), eq(users.isActive, true)));
    recipientIds = pcs.map((p) => p.id);
  }
  if (!recipientIds.length) return [];

  return notifyMany(recipientIds, {
    type: 'CHECKLIST_PENDING_VERIFICATION',
    title: `${await runTitleOf(instance)} awaiting verification`,
    message: `"${instance.title}" is ready for your review.`,
    checklistInstanceId: instance._id.toString(),
  });
}

export const notifyChecklistAwaitingHead = async (instance: VerifiableChecklistInstance, headIds: string[]) => {
  if (!headIds.length) return notifyChecklistPendingVerification(instance);
  return notifyMany(headIds, {
    type: 'CHECKLIST_PENDING_VERIFICATION',
    title: `${await runTitleOf(instance)} waiting for you`,
    message: `"${instance.title}" was submitted by your team. Approve it or send it back.`,
    checklistInstanceId: instance._id.toString(),
  });
}

/** The active heads who look after a run, except one who fills it. */
const headIdsOf = async (instance: { isCritical: boolean; assigneeIds?: unknown[] }): Promise<string[]> => {
  const assigneeIds = (instance.assigneeIds ?? []).map(String);
  const departmentIds = [...(await headDepartmentIdsOf(instance, assigneeIds))];
  if (!departmentIds.length) return [];
  const heads = await db
    .select({ id: users.id })
    .from(users)
    .where(and(inArray(users.role, ['MANAGER', 'SENIOR']), inArray(users.departmentId, departmentIds), eq(users.isActive, true), notInArray(users.id, assigneeIds)));
  return heads.map((h) => h.id);
};

/** A PC can't decide a run that has a head, so they are not asked to. */
const withoutPcs = async (ids: string[]): Promise<string[]> => {
  if (!ids.length) return [];
  const rows = await db.select({ id: users.id }).from(users).where(and(inArray(users.id, ids), ne(users.role, 'PC')));
  return rows.map((r) => r.id);
};

export const notifyChecklistApprovalReminder = async (instance: VerifiableChecklistInstance & { reviewerIds?: string[]; hoursWaiting: number; isCritical: boolean; stage?: 'HOD' | 'PC' | null }) => {
  const coordinatorRun = await isCoordinatorRun(instance._id.toString());
  let recipientIds = (instance.reviewerIds ?? []).map((id) => id.toString());
  const headIds = !coordinatorRun && instance.stage !== 'PC' ? await headIdsOf(instance) : [];
  if (coordinatorRun) {
    recipientIds = await coordinatorReviewerIds((instance.assigneeIds ?? []).map((id) => id.toString()));
  } else if (instance.stage === 'HOD' && headIds.length) {
    recipientIds = [...new Set([...headIds, ...(await withoutPcs(recipientIds))])];
  } else if (!recipientIds.length) {
    recipientIds.push(...headIds);
    if (instance.storeId && (instance.stage !== 'HOD' || !recipientIds.length)) {
      const pcs = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, 'PC'), eq(users.storeId, instance.storeId.toString()), eq(users.isActive, true)));
      recipientIds.push(...pcs.map((p) => p.id));
    }
  }
  if (!recipientIds.length) return [];

  const sent = await notifyMany(recipientIds, {
    type: 'CHECKLIST_PENDING_VERIFICATION',
    title: `${await runTitleOf(instance)} waiting for approval`,
    message: `"${instance.title}" has been waiting for approval for ${formatWaiting(instance.hoursWaiting)}.`,
    checklistInstanceId: instance._id.toString(),
  });

  const assigneeSet = new Set((instance.assigneeIds ?? []).map((id) => id.toString()));
  const alreadyTold = new Set(recipientIds);
  const heads = await db
    .select({ superiorId: users.reportsToId })
    .from(users)
    .where(and(inArray(users.id, recipientIds), eq(users.isActive, true)));
  const superiorIds = [...new Set(heads.map((h) => h.superiorId).filter((id): id is string => !!id && !alreadyTold.has(id) && !assigneeSet.has(id)))];
  if (superiorIds.length) {
    const active = await db.select({ id: users.id }).from(users).where(and(inArray(users.id, superiorIds), eq(users.isActive, true)));
    if (active.length) {
      await notifyMany(active.map((a) => a.id), {
        type: 'CHECKLIST_PENDING_VERIFICATION',
        title: 'Approval running late in your team',
        message: `"${instance.title}" has been waiting for approval for ${formatWaiting(instance.hoursWaiting)}.`,
        checklistInstanceId: instance._id.toString(),
      });
    }
  }
  return sent;
}

export const notifyChecklistApprovalEscalation = async (instance: VerifiableChecklistInstance & { hoursWaiting: number; isCritical: boolean; stage?: 'HOD' | 'PC' | null }) => {
  const withHead = instance.stage === 'HOD' && (await headIdsOf(instance)).length > 0;
  const roles = withHead || (await isCoordinatorRun(instance._id.toString())) ? ['ADMIN', 'OWNER'] as const : ['ADMIN', 'PC', 'OWNER'] as const;
  const people = await db
    .select({ id: users.id })
    .from(users)
    .where(and(inArray(users.role, [...roles]), eq(users.isActive, true)));
  const recipientIds = people.map((p) => p.id);
  if (!recipientIds.length) return [];

  return notifyMany(recipientIds, {
    type: 'CHECKLIST_PENDING_VERIFICATION',
    title: `${await runTitleOf(instance)} still waiting for approval`,
    message: `"${instance.title}" has been waiting for approval for ${formatWaiting(instance.hoursWaiting)} and nobody has reviewed it yet.`,
    checklistInstanceId: instance._id.toString(),
  });
}

export const notifyChecklistVerificationResult = async (instance: VerifiableChecklistInstance, action: 'APPROVE' | 'REJECT', note: string | undefined) => {
  const recipientIds = (instance.assigneeIds ?? []).map((id) => id.toString());
  if (!recipientIds.length) return [];

  const verb = action === 'APPROVE' ? 'verified' : 'sent back for changes';
  return notifyMany(recipientIds, {
    type: `CHECKLIST_${action === 'APPROVE' ? 'APPROVED' : 'REJECTED'}`,
    title: action === 'APPROVE' ? 'Verified' : 'Sent back for changes',
    message: note ? `"${instance.title}" was ${verb}: ${note}` : `"${instance.title}" was ${verb}.`,
    checklistInstanceId: instance._id.toString(),
  });
}

export const notifyAreaManagersOfChecklistFlag = async (instance: VerifiableChecklistInstance, item: { label: string }) => {
  const admins = await db.select({ id: users.id }).from(users).where(and(eq(users.role, 'ADMIN'), eq(users.isActive, true)));
  const recipientIds = admins.map((a) => a.id);
  if (!recipientIds.length) return [];

  return notifyMany(recipientIds, {
    type: 'CHECKLIST_CONDITIONAL_FLAG',
    title: `${await runTitleOf(instance)} flagged for review`,
    message: `"${item.label}" on "${instance.title}" needs attention.`,
    checklistInstanceId: instance._id.toString(),
  });
}

/** What is left on a checklist whose questions are all answered but that nobody submitted. */
const draftTask = (photosMissing: number) =>
  photosMissing > 0
    ? `${photosMissing} ${photosMissing === 1 ? 'question still needs its photo' : 'questions still need their photos'}. Add ${photosMissing === 1 ? 'it' : 'them'}, then submit.`
    : 'You forgot to submit it. Open it and press Submit.';

/** `draft` is set when every question was answered but the checklist was never submitted: its answers are kept and it can still be sent. */
export const notifyChecklistOverdue = async (instance: VerifiableChecklistInstance & { closed?: boolean; fillUntil?: string; draft?: { photosMissing: number } }) => {
  const assigneeIds = instance.closed ? [] : (instance.assigneeIds ?? []).map((id) => id.toString());
  const pcs = instance.storeId
    ? await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.role, 'PC'), eq(users.storeId, instance.storeId.toString()), eq(users.isActive, true)))
    : [];
  const pcIds = pcs.map((p) => p.id);

  const noun = await runTitleOf(instance);
  const results = [];
  if (assigneeIds.length) {
    results.push(
      ...(await notifyMany(assigneeIds, {
        type: 'CHECKLIST_OVERDUE',
        title: instance.draft ? `${noun} not submitted` : `${noun} overdue`,
        message: instance.draft
          ? `"${instance.title}" is saved as a draft and counts as missed. ${draftTask(instance.draft.photosMissing)}`
          : instance.fillUntil
          ? `"${instance.title}" is overdue. You can still fill it in until ${instance.fillUntil}.`
          : `"${instance.title}" is overdue. Fill it in as soon as you can.`,
        checklistInstanceId: instance._id.toString(),
      })),
    );
  }
  if (pcIds.length) {
    results.push(
      ...(await notifyMany(pcIds, {
        type: 'CHECKLIST_OVERDUE_ESCALATION',
        title: instance.draft ? `${noun} not submitted` : `${noun} overdue`,
        message: instance.draft
          ? `"${instance.title}" was filled in but never submitted${instance.draft.photosMissing > 0 ? ', and photos are missing' : ''}.`
          : instance.closed
          ? `"${instance.title}" closed without being filled in.`
          : `"${instance.title}" is overdue and still hasn't been filled in.`,
        checklistInstanceId: instance._id.toString(),
      })),
    );
  }
  return results;
}

export const notifyChecklistLateWindowClosing = async (instance: { _id: string; title: string; assigneeIds: string[]; minutesLeft: number; closesAt: string }) => {
  if (!instance.assigneeIds.length) return [];
  return notifyMany(instance.assigneeIds, {
    type: 'CHECKLIST_OVERDUE',
    title: `${await runTitleOf(instance)} closing soon`,
    message: `"${instance.title}" closes at ${instance.closesAt}, about ${instance.minutesLeft} min from now. Fill it in before then.`,
    checklistInstanceId: instance._id,
  });
}

export const notifyChecklistOpened = async (instance: { _id: string; title: string; assigneeIds: string[]; closesAt: string | null }) => {
  return notifyMany(instance.assigneeIds, {
    type: 'CHECKLIST_OPENED',
    title: `${await runTitleOf(instance)} is open`,
    message: instance.closesAt ? `"${instance.title}" is open now. It closes at ${instance.closesAt}.` : `"${instance.title}" is open now.`,
    checklistInstanceId: instance._id,
  });
}

export const notifyChecklistDueSoon = async (instance: { _id: string; title: string; assigneeIds: string[]; minutesLeft: number; closesAt: string }) => {
  return notifyMany(instance.assigneeIds, {
    type: 'CHECKLIST_DUE_SOON',
    title: `${await runTitleOf(instance)} closing soon`,
    message: `"${instance.title}" closes at ${instance.closesAt}, in about ${instance.minutesLeft} min. Finish it and submit it before then.`,
    checklistInstanceId: instance._id,
  });
}

const EXHIBITION_CLOSING_NOTE = {
  final: { whole: 'A few minutes now keeps the whole exhibition on time.', day: 'A few minutes now keeps today on time.' },
  tonight: { whole: "closes at midnight, the end of the exhibition's last day.", day: "closes at midnight. Tomorrow's checklist starts fresh." },
} as const;

/** The evening an exhibition run closes at midnight: the exhibition's last day, or every day for a run that resets daily. */
export const notifyChecklistExhibitionClosing = async (instance: { _id: string; title: string; assigneeIds: string[]; done: number; total: number; finalCall?: boolean; oneDay?: boolean }) => {
  const left = Math.max(instance.total - instance.done, 0);
  const progress = `${instance.done} of ${instance.total} done${left ? `, just ${left} to go` : ''}.`;
  const span = instance.oneDay ? 'day' : 'whole';
  return notifyMany(instance.assigneeIds, instance.finalCall ? {
    type: 'CHECKLIST_DUE_SOON',
    title: 'Exhibition checklist closes in 2 hours',
    message: `"${instance.title}" closes at midnight. ${progress} ${EXHIBITION_CLOSING_NOTE.final[span]}`,
    checklistInstanceId: instance._id,
  } : {
    type: 'CHECKLIST_DUE_SOON',
    title: 'Exhibition checklist closes tonight',
    message: `"${instance.title}" ${EXHIBITION_CLOSING_NOTE.tonight[span]} ${progress} There is still time to finish and submit it.`,
    checklistInstanceId: instance._id,
  });
}

const EXHIBITION_RESET_NOTE: Record<ChecklistExhibitionReset, (lastDay: string) => string> = {
  EXHIBITION: (lastDay) => `opens tomorrow and stays open until ${lastDay}. One checklist covers the whole exhibition, so you can fill it in as you go.`,
  DAILY: (lastDay) => `starts tomorrow and runs until ${lastDay}. A fresh checklist opens every day of the exhibition, so fill each day's before midnight.`,
};

/** The day before an exhibition: its checklist opens tomorrow. Sent per checklist, before any run exists. */
export const notifyChecklistExhibitionTomorrow = async (definition: { definitionId: string; name: string; assigneeIds: string[]; place: string | null; lastDay: string; reset: ChecklistExhibitionReset }) => {
  const where = definition.place ? ` at ${definition.place}` : '';
  return notifyMany(definition.assigneeIds, {
    type: 'CHECKLIST_EXHIBITION_TOMORROW',
    title: 'Exhibition checklist starts tomorrow',
    message: `"${definition.name}"${where} ${EXHIBITION_RESET_NOTE[definition.reset](definition.lastDay)}`,
  });
}

export const notifyChecklistDraftReminder = async (instance: VerifiableChecklistInstance & { remaining: number }) => {
  const assigneeIds = (instance.assigneeIds ?? []).map((id) => id.toString());
  if (!assigneeIds.length) return [];
  return notifyMany(assigneeIds, {
    type: 'CHECKLIST_DRAFT_REMINDER',
    title: `Finish your ${(await runTitleOf(instance)).toLowerCase()}`,
    message: `You started "${instance.title}" but haven't finished it. ${instance.remaining} item${instance.remaining === 1 ? '' : 's'} left.`,
    checklistInstanceId: instance._id.toString(),
  });
}

export const notifyChecklistSubmitReminder = async (instance: VerifiableChecklistInstance & { photosMissing: number }) => {
  const assigneeIds = (instance.assigneeIds ?? []).map((id) => id.toString());
  if (!assigneeIds.length) return [];
  return notifyMany(assigneeIds, {
    type: 'CHECKLIST_DRAFT_REMINDER',
    title: `Submit your ${(await runTitleOf(instance)).toLowerCase()}`,
    message: `"${instance.title}" is saved as a draft, not submitted. ${draftTask(instance.photosMissing)}`,
    checklistInstanceId: instance._id.toString(),
  });
}
