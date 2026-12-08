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

const ids = <T extends { id: string }>(rows: T[]) => rows.map((r) => r.id)

/**
 * Admin/PC one-click reset: wipes every response on a run (answers, remarks, N/A, photos, audit ticks) whatever its
 * status, so the people on it start again. Tickets raised from it stay, as they are their own records.
 */
export const resetRunResponses = async (id: string, user: AccessTokenPayload) => {
    if (!isAdminOrPc(user.role)) throw AppError.forbidden("Only an admin or PC can reset a checklist.")

    const [instance] = await db.select().from(checklistInstances)
        .where(and(eq(checklistInstances.id, id), isNull(checklistInstances.deletedAt))).limit(1)
    if (!instance) throw AppError.notFound("Checklist instance not found")

    const itemIds = ids(await db.select({ id: checklistInstanceItems.id }).from(checklistInstanceItems).where(eq(checklistInstanceItems.instanceId, id)))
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
        await tx.update(checklistInstances).set({ ...CLEARED_RUN, updatedAt: now }).where(eq(checklistInstances.id, id))
        if (itemIds.length) {
            await tx.update(checklistInstanceItems).set({ ...CLEARED_ITEM, updatedAt: now }).where(inArray(checklistInstanceItems.id, itemIds))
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
        after: { verificationStatus: "NOT_SUBMITTED", photosRemoved: itemImages.length + submissionImages.length },
    })
    const assigneeIds = (await db.select({ userId: checklistInstanceAssignees.userId }).from(checklistInstanceAssignees)
        .where(eq(checklistInstanceAssignees.instanceId, id))).map((r) => r.userId)
    await dropChecklistSummaries(assigneeIds)
    emitChecklistEvent("checklist-instance:updated", { storeId: instance.storeId }, { instanceId: id })
    return getPopulatedInstanceById(id)
}
