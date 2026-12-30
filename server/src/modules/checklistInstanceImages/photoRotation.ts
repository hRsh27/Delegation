import path from "node:path"
import { and, eq } from "drizzle-orm"
import { z } from "zod"
import { db } from "../../config/db.js"
import { checklistInstanceImages, checklistInstanceItemSubmissionImages } from "../../db/schema/index.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { AppError } from "../../utils/AppError.js"
import { writeTurnedCopy, type QuarterTurns } from "../../utils/imageOrientation.js"
import { warmListVariants } from "../../utils/imageVariants.js"
import { isAdminOrPc } from "../../utils/roles.js"
import { removeUploadedFile, uploadedFilePath } from "../../utils/uploadFiles.js"
import { auditService } from "../audit/audit.service.js"

export const rotatePhotoSchema = z.object({ quarterTurns: z.union([z.literal(1), z.literal(2), z.literal(3)]) })

const PHOTO_TABLES = {
    ChecklistInstanceImage: checklistInstanceImages,
    ChecklistInstanceItemSubmissionImage: checklistInstanceItemSubmissionImages,
} as const

/**
 * Turns a checklist photo for everyone. Only how it is shown changes, so a finished run can still be
 * straightened, and the photo keeps the hash that spots the same file being sent again.
 */
export const rotateChecklistPhoto = async (entityType: keyof typeof PHOTO_TABLES, imageId: string, quarterTurns: QuarterTurns, user: AccessTokenPayload) => {
    if (!isAdminOrPc(user.role)) throw AppError.forbidden("Only an admin or PC can turn a photo for everyone")

    const table = PHOTO_TABLES[entityType]
    const [image] = await db.select({ id: table.id, url: table.url, mimeType: table.mimeType, sizeBytes: table.sizeBytes }).from(table).where(eq(table.id, imageId)).limit(1)
    if (!image) throw AppError.notFound("Image not found")
    const source = image.mimeType.startsWith("image/") ? uploadedFilePath(image.url) : null
    if (!source) throw AppError.badRequest("Only a photo can be turned")

    const turned = await writeTurnedCopy(source, quarterTurns).catch(() => {
        throw AppError.badRequest("This photo can't be turned. Its file could not be read.")
    })
    const next = { url: `${path.posix.dirname(image.url)}/${path.basename(turned.filePath)}`, sizeBytes: turned.sizeBytes }
    const [saved] = await db.update(table).set({ ...next, updatedAt: new Date() }).where(and(eq(table.id, imageId), eq(table.url, image.url)))
    if (saved.affectedRows === 0) {
        removeUploadedFile(next.url)
        throw AppError.conflict("Someone just turned this photo. Reload to see it.")
    }
    removeUploadedFile(image.url)
    void warmListVariants([next.url])

    await auditService.record({ entityType, entityId: imageId, action: "UPDATE", actorId: user.sub, before: image, after: { ...image, ...next } })
    return { id: imageId, ...next }
}
