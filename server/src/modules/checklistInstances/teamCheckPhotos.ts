import { and, eq, inArray, isNull } from "drizzle-orm"
import { db } from "../../config/db.js"
import {
    checklistInstanceItems,
    checklistInstanceItemSubmissionAccessories,
    checklistInstanceItemSubmissionImages,
    checklistInstanceItemSubmissions,
} from "../../db/schema/index.js"
import { groupBy } from "../../utils/groupBy.js"

type PhotoRule = { requiredImageCount: number; requiresLivePhoto: boolean; auditPhotoOnlyOnMiss: boolean }
type CheckedPerson = {
    isDone: boolean
    isNotApplicable: boolean
    accessories: readonly { checked: boolean }[]
    images: readonly { captureMethod: string }[]
}

/**
 * How many more photos a checked person still owes. Zero when they are skipped, not checked yet, or have everything on
 * a question that only wants a photo when something is missing. Keep in step with the client's teamCheckPhotos.ts.
 */
export const personPhotosOwed = (rule: PhotoRule, person: CheckedPerson): number => {
    if (!person.isDone || person.isNotApplicable) return 0
    if (rule.auditPhotoOnlyOnMiss && person.accessories.every((a) => a.checked)) return 0
    const qualifying = rule.requiresLivePhoto ? person.images.filter((img) => img.captureMethod === "LIVE") : person.images
    return Math.max(Math.max(1, rule.requiredImageCount) - qualifying.length, 0)
}

export type TeamCheckOwingPhotos = { id: string; label: string; isDone: boolean }

/** The team checks on a run where someone already checked still owes a photo. */
export const teamChecksOwingPhotos = async (instanceId: string): Promise<TeamCheckOwingPhotos[]> => {
    const items = await db.select({
        id: checklistInstanceItems.id,
        label: checklistInstanceItems.label,
        isDone: checklistInstanceItems.isDone,
        requiredImageCount: checklistInstanceItems.requiredImageCount,
        requiresLivePhoto: checklistInstanceItems.requiresLivePhoto,
        auditPhotoOnlyOnMiss: checklistInstanceItems.auditPhotoOnlyOnMiss,
    }).from(checklistInstanceItems).where(and(
        eq(checklistInstanceItems.instanceId, instanceId),
        eq(checklistInstanceItems.itemType, "AUDIT"),
        eq(checklistInstanceItems.isNotApplicable, false),
        isNull(checklistInstanceItems.waivedAt),
    )).orderBy(checklistInstanceItems.order)
    if (!items.length) return []

    const people = await db.select({ id: checklistInstanceItemSubmissions.id, itemId: checklistInstanceItemSubmissions.itemId, isDone: checklistInstanceItemSubmissions.isDone, isNotApplicable: checklistInstanceItemSubmissions.isNotApplicable })
        .from(checklistInstanceItemSubmissions)
        .where(and(inArray(checklistInstanceItemSubmissions.itemId, items.map((i) => i.id)), eq(checklistInstanceItemSubmissions.isDone, true)))
    if (!people.length) return []

    const personIds = people.map((p) => p.id)
    const [accessories, images] = await Promise.all([
        db.select({ submissionId: checklistInstanceItemSubmissionAccessories.submissionId, checked: checklistInstanceItemSubmissionAccessories.checked })
            .from(checklistInstanceItemSubmissionAccessories).where(inArray(checklistInstanceItemSubmissionAccessories.submissionId, personIds)),
        db.select({ submissionId: checklistInstanceItemSubmissionImages.submissionId, captureMethod: checklistInstanceItemSubmissionImages.captureMethod })
            .from(checklistInstanceItemSubmissionImages).where(and(inArray(checklistInstanceItemSubmissionImages.submissionId, personIds), eq(checklistInstanceItemSubmissionImages.purpose, "UNIFORM"))),
    ])
    const accessoriesOf = groupBy(accessories, (a) => a.submissionId)
    const imagesOf = groupBy(images, (img) => img.submissionId)
    const peopleOf = groupBy(people, (p) => p.itemId)

    return items
        .filter((item) => (peopleOf.get(item.id) ?? []).some((p) =>
            personPhotosOwed(item, { ...p, accessories: accessoriesOf.get(p.id) ?? [], images: imagesOf.get(p.id) ?? [] }) > 0))
        .map(({ id, label, isDone }) => ({ id, label, isDone }))
}

/** Whether anyone checked on a run has something missing. Keep in step with the client's hasMissingTicks. */
export const hasMissingTicks = async (instanceId: string): Promise<boolean> => {
    const [row] = await db.select({ id: checklistInstanceItemSubmissionAccessories.id })
        .from(checklistInstanceItems)
        .innerJoin(checklistInstanceItemSubmissions, eq(checklistInstanceItemSubmissions.itemId, checklistInstanceItems.id))
        .innerJoin(checklistInstanceItemSubmissionAccessories, eq(checklistInstanceItemSubmissionAccessories.submissionId, checklistInstanceItemSubmissions.id))
        .where(and(
            eq(checklistInstanceItems.instanceId, instanceId),
            eq(checklistInstanceItems.itemType, "AUDIT"),
            eq(checklistInstanceItems.isNotApplicable, false),
            isNull(checklistInstanceItems.waivedAt),
            eq(checklistInstanceItemSubmissions.isDone, true),
            eq(checklistInstanceItemSubmissions.isNotApplicable, false),
            eq(checklistInstanceItemSubmissionAccessories.checked, false),
        )).limit(1)
    return !!row
}
