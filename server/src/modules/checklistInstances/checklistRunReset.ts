import { and, eq, inArray, isNull } from "drizzle-orm"
import { db } from "../../config/db.js"
import {
    checklistInstances,
    checklistInstanceAssignees,
    checklistInstanceItems,
    checklistInstanceImages,
    checklistInstanceItemSubmissions,
    checklistInstanceItemSubmissionAccessories,
    checklistInstanceItemSubmissionImages,
} from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import { isAdminOrPc } from "../../utils/roles.js"
import { removeUploadedFile } from "../../utils/uploadFiles.js"
import { auditService } from "../audit/audit.service.js"
import { emitChecklistEvent } from "../../sockets/checklistEvent.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { dropChecklistSummaries, getPopulatedInstanceById } from "./checklistInstanceShared.js"
import { assertRunOpenForUser } from "./checklistMissedRun.js"
import { runNoun } from "./runNoun.js"

/** Every answer a person can give on a question, back to empty. The questions, people and settings stay. */
export const CLEARED_ITEM = {
    booleanAnswer: null, textValue: null, numericValue: null, dateValue: null,
    gpsLat: null, gpsLng: null, gpsAccuracy: null, gpsCapturedAt: null,
    signatureValue: null, secondSignatureValue: null, conditionalReasonValue: null,
    remarks: null, isDone: false, isNotApplicable: false, completedAt: null, completedBy: null,
    reviewRemark: null, sendBackNote: null, sendBackCount: 0, sendBackPhotoOnly: false, sentBackFrom: null,
    waivedAt: null, waivedBy: null, waiveReason: null,
} as const

/** The run's own state, back to "not started": no submission, review, send-back or approval left on it. */
export const CLEARED_RUN = {
    verificationStatus: "NOT_SUBMITTED", submittedAt: null, submittedBy: null,
    verifiedBy: null, verifiedAt: null, verificationNote: null,
    approvalStage: null, hodApprovedBy: null, hodApprovedAt: null,
    rejectionCount: 0, sentBackAt: null, sentBackFixBy: null, completedFirstAt: null,
    approvalReminderSentAt: null, approvalEscalatedAt: null,
} as const

/**
 * What the person filling a run clears when they start it over before submitting: only their own answers. Review,
 * send-back and waiver records belong to the reviewers and stay.
 */
export const FILLER_CLEARED_ITEM = {
    booleanAnswer: null, textValue: null, numericValue: null, dateValue: null,
    gpsLat: null, gpsLng: null, gpsAccuracy: null, gpsCapturedAt: null,
    signatureValue: null, secondSignatureValue: null, conditionalReasonValue: null,
    remarks: null, isDone: false, isNotApplicable: false, completedAt: null, completedBy: null,
} as const

const ids = <T extends { id: string }>(rows: T[]) => rows.map((r) => r.id)

type ResetMode = "full" | "filler"

/**
 * Admin/PC may reset any run whatever its status. Whoever the run is assigned to may start their own run over while
 * it is still theirs to fill: not submitted yet and not closed.
 */
const resetModeFor = async (
    instance: { id: string; verificationStatus: string; scoringMode: string },
    user: AccessTokenPayload,
): Promise<ResetMode> => {
    if (isAdminOrPc(user.role)) return "full"
    const assignee = await db.select({ userId: checklistInstanceAssignees.userId }).from(checklistInstanceAssignees)
        .where(and(eq(checklistInstanceAssignees.instanceId, instance.id), eq(checklistInstanceAssignees.userId, user.sub))).limit(1)
    if (!assignee.length) throw AppError.forbidden(`Only the people on this ${runNoun(instance)}, PC or an admin can reset it.`)
    if (instance.verificationStatus !== "NOT_SUBMITTED") {
        throw AppError.badRequest(`This ${runNoun(instance)} is already submitted. Use Change answers within 30 minutes, or ask PC or an admin.`)
    }
    await assertRunOpenForUser(instance.id, user)
    return "filler"
}

/**
 * One-click reset: wipes every response on a run (answers, remarks, N/A, photos, audit ticks) so the people on it start
 * again. Admin/PC do it on any run and also clear its review history; the person filling it does it before submitting
 * and clears only their answers (waived questions stay waived). Tickets raised from it stay, as they are their own records.
 */
export const resetRunResponses = async (id: string, user: AccessTokenPayload) => {
    const [instance] = await db.select().from(checklistInstances)
        .where(and(eq(checklistInstances.id, id), isNull(checklistInstances.deletedAt))).limit(1)
    if (!instance) throw AppError.notFound("Checklist instance not found")
    const mode = await resetModeFor(instance, user)

    const itemIds = ids(await db.select({ id: checklistInstanceItems.id }).from(checklistInstanceItems)
        .where(mode === "full"
            ? eq(checklistInstanceItems.instanceId, id)
            : and(eq(checklistInstanceItems.instanceId, id), isNull(checklistInstanceItems.waivedAt))))
    const itemImages = itemIds.length
        ? await db.select({ id: checklistInstanceImages.id, url: checklistInstanceImages.url }).from(checklistInstanceImages)
            .where(inArray(checklistInstanceImages.checklistInstanceItemId, itemIds))
        : []
    const submissionIds = itemIds.length
        ? ids(await db.select({ id: checklistInstanceItemSubmissions.id }).from(checklistInstanceItemSubmissions)
            .where(inArray(checklistInstanceItemSubmissions.itemId, itemIds)))
        : []
    const submissionImages = submissionIds.length
        ? await db.select({ id: checklistInstanceItemSubmissionImages.id, url: checklistInstanceItemSubmissionImages.url }).from(checklistInstanceItemSubmissionImages)
            .where(inArray(checklistInstanceItemSubmissionImages.submissionId, submissionIds))
        : []
    const now = new Date()

    await db.transaction(async (tx) => {
        await tx.update(checklistInstances).set(mode === "full" ? { ...CLEARED_RUN, updatedAt: now } : { updatedAt: now }).where(eq(checklistInstances.id, id))
        if (itemIds.length) {
            await tx.update(checklistInstanceItems).set({ ...(mode === "full" ? CLEARED_ITEM : FILLER_CLEARED_ITEM), updatedAt: now }).where(inArray(checklistInstanceItems.id, itemIds))
        }
        if (itemImages.length) await tx.delete(checklistInstanceImages).where(inArray(checklistInstanceImages.id, ids(itemImages)))
        if (submissionIds.length) {
            await tx.update(checklistInstanceItemSubmissions)
                .set({ remarks: null, isDone: false, isNotApplicable: false, dressTypeId: null, completedAt: null, updatedAt: now })
                .where(inArray(checklistInstanceItemSubmissions.id, submissionIds))
            await tx.update(checklistInstanceItemSubmissionAccessories).set({ checked: false })
                .where(inArray(checklistInstanceItemSubmissionAccessories.submissionId, submissionIds))
        }
        if (submissionImages.length) {
            await tx.delete(checklistInstanceItemSubmissionImages).where(inArray(checklistInstanceItemSubmissionImages.id, ids(submissionImages)))
        }
    })

    // Files go only once the rows are gone, so a failed reset never leaves answers pointing at missing photos.
    for (const image of [...itemImages, ...submissionImages]) removeUploadedFile(image.url)

    await auditService.record({
        entityType: "ChecklistInstance", entityId: id, action: "RESET", actorId: user.sub,
        before: { verificationStatus: instance.verificationStatus, submittedAt: instance.submittedAt, submittedBy: instance.submittedBy },
        after: { verificationStatus: "NOT_SUBMITTED", photosRemoved: itemImages.length + submissionImages.length, ...(mode === "filler" ? { by: "filler" } : {}) },
    })
    const assigneeIds = (await db.select({ userId: checklistInstanceAssignees.userId }).from(checklistInstanceAssignees)
        .where(eq(checklistInstanceAssignees.instanceId, id))).map((r) => r.userId)
    await dropChecklistSummaries(assigneeIds)
    emitChecklistEvent("checklist-instance:updated", { storeId: instance.storeId }, { instanceId: id })
    return getPopulatedInstanceById(id)
}
