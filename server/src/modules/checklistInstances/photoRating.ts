import { and, eq, gt, inArray, isNull } from "drizzle-orm"
import { db } from "../../config/db.js"
import { checklistInstanceImages, checklistInstanceItems } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import { passingPhotos } from "../checklistInstanceImages/photoFailure.js"
import { photosStillOwed } from "./checklistItemValidators.js"

/**
 * A rating question that asks for photos scores each photo on its own, and the question's
 * value is the average. Everything that reads `numericValue` (points, good-answer rules,
 * reports) keeps working, because the average is stored there.
 */

type RatedItem = { itemType: string; requiredImageCount: number }
type ScoredPhoto = { score?: number | null; reviewStatus?: string | null; captureMethod?: string | null }

export const ratesEachPhoto = (item: RatedItem): boolean => item.itemType === "RATING" && item.requiredImageCount > 0

/** The average of the scores given, to one decimal. Null when nothing is scored yet. */
export const photoScoreAverage = (photos: readonly ScoredPhoto[]): number | null => {
    const scores = passingPhotos(photos).map((p) => p.score).filter((s): s is number => typeof s === "number")
    if (scores.length === 0) return null
    return Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 10) / 10
}

export const unscoredPhotoCount = (photos: readonly ScoredPhoto[]): number =>
    passingPhotos(photos).filter((p) => p.score == null).length

const loadPhotos = (itemId: string) =>
    db.select().from(checklistInstanceImages).where(and(
        eq(checklistInstanceImages.checklistInstanceItemId, itemId),
        eq(checklistInstanceImages.purpose, "GENERAL"),
    ))

/** The value a photo-scored question finishes with, or why it can't finish yet. */
export const photoRatingValueOrThrow = async (item: RatedItem & { id: string; requiresLivePhoto: boolean }): Promise<number> => {
    const photos = await loadPhotos(item.id)
    const owed = photosStillOwed(item, photos)
    if (owed > 0) {
        throw AppError.badRequest(`Add ${owed} more ${item.requiresLivePhoto ? "live " : ""}${owed === 1 ? "photo" : "photos"} and score ${owed === 1 ? "it" : "them"} first.`)
    }
    const unscored = unscoredPhotoCount(photos)
    if (unscored > 0) {
        throw AppError.badRequest(unscored === 1 ? "1 photo still needs a score." : `${unscored} photos still need a score.`)
    }
    const average = photoScoreAverage(photos)
    if (average === null) throw AppError.badRequest("Score each photo before finishing this question.")
    return average
}

/**
 * Keeps a finished question's average in step after its photos change: one removed, or one
 * failed by the reviewer. A question that is still open has no value to keep in step.
 */
export const refreshPhotoRating = async (itemId: string): Promise<boolean> => {
    const [item] = await db.select().from(checklistInstanceItems).where(eq(checklistInstanceItems.id, itemId)).limit(1)
    if (!item || !ratesEachPhoto(item) || !item.isDone || item.isNotApplicable) return false
    const average = photoScoreAverage(await loadPhotos(itemId))
    if (average === null || average === item.numericValue) return false
    await db.update(checklistInstanceItems).set({ numericValue: average, updatedAt: new Date() }).where(eq(checklistInstanceItems.id, itemId))
    return true
}

/** The photo-scored questions on a run with a photo nobody has scored. Submit refuses until there are none. */
export const unscoredPhotoQuestions = async (instanceId: string): Promise<string[]> => {
    const items = await db
        .select({ id: checklistInstanceItems.id, label: checklistInstanceItems.label, order: checklistInstanceItems.order })
        .from(checklistInstanceItems)
        .where(and(
            eq(checklistInstanceItems.instanceId, instanceId),
            eq(checklistInstanceItems.itemType, "RATING"),
            gt(checklistInstanceItems.requiredImageCount, 0),
            eq(checklistInstanceItems.isNotApplicable, false),
            isNull(checklistInstanceItems.waivedAt),
        ))
    if (items.length === 0) return []
    const photos = await db.select().from(checklistInstanceImages).where(and(
        inArray(checklistInstanceImages.checklistInstanceItemId, items.map((i) => i.id)),
        eq(checklistInstanceImages.purpose, "GENERAL"),
    ))
    return items
        .filter((item) => unscoredPhotoCount(photos.filter((p) => p.checklistInstanceItemId === item.id)) > 0)
        .sort((a, b) => a.order - b.order)
        .map((item) => item.label)
}
