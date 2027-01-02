import path from "node:path"
import fs from "node:fs"
import { removeUploadedFile } from "../../utils/uploadFiles.js"
import { db } from "../../config/db.js"
import { checklistInstanceItemSubmissions, checklistInstanceItemSubmissionImages, checklistInstanceItems } from "../../db/schema/index.js"
import type { TEAM_CHECK_IMAGE_PURPOSES } from "../../db/schema/checklistInstance.js"
import { and, eq, gt, inArray } from "drizzle-orm"
import { repeatWindowStart, splitRepeatedUploads } from "../../utils/repeatedUploads.js"
import { uprightAll } from "../../utils/imageOrientation.js"
import { warmListVariants } from "../../utils/imageVariants.js"
import { createId } from "@paralleldrive/cuid2"
import { AppError } from "../../utils/AppError.js"
import { assertCanAccess, assertPersonPhotosEditable, assertSubmissionRunEditable } from "../checklistInstanceItemSubmissions/checklistInstanceItemSubmission.service.js"
import { auditService } from "../audit/audit.service.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"

const UPLOAD_DIR = "checklist-instance-submissions"

type TeamCheckImagePurpose = (typeof TEAM_CHECK_IMAGE_PURPOSES)[number]

const MAX_PROOF_FILES = 5
const isPdf = (file: Express.Multer.File) => file.mimetype === "application/pdf"

const discardFiles = (files: Express.Multer.File[]) => files.forEach((f) => fs.unlink(f.path, () => {}))

export const checklistInstanceItemSubmissionImageService = {
    async upload(submissionId: string, files: Express.Multer.File[], captureMethod: "LIVE" | "GALLERY", purpose: TeamCheckImagePurpose, user: AccessTokenPayload) {
        const [submission] = await db.select().from(checklistInstanceItemSubmissions).where(eq(checklistInstanceItemSubmissions.id, submissionId)).limit(1)
        if (!submission) throw AppError.notFound("Submission not found")

        const [item] = await db.select().from(checklistInstanceItems).where(eq(checklistInstanceItems.id, submission.itemId)).limit(1)
        if (!item) throw AppError.notFound("Checklist item not found")
        await assertCanAccess(item.instanceId, user)
        await assertSubmissionRunEditable(item.instanceId, user)

        try {
            await assertPersonPhotosEditable(submission, item.instanceId)
        } catch (err) {
            discardFiles(files)
            throw err
        }

        const refused = purpose === "PROOF"
            ? files.some((file) => file.mimetype.startsWith("video/")) && "Add a photo or a PDF of the proof."
            : files.some(isPdf) && "A photo is needed here, not a PDF."
        if (refused) {
            discardFiles(files)
            throw AppError.badRequest(refused)
        }

        if (!files.length) {
            throw AppError.badRequest(purpose === "PROOF" ? "Add a photo or a PDF. Check that the file is not too large." : "No valid image files were received (check file type and size)")
        }

        const saved = await db.select({ id: checklistInstanceItemSubmissionImages.id })
            .from(checklistInstanceItemSubmissionImages)
            .where(and(eq(checklistInstanceItemSubmissionImages.submissionId, submission.id), eq(checklistInstanceItemSubmissionImages.purpose, purpose)))

        if (purpose === "PROOF" && saved.length + files.length > MAX_PROOF_FILES) {
            discardFiles(files)
            throw AppError.badRequest(`A person can have at most ${MAX_PROOF_FILES} proof files. Delete one first.`)
        }

        if (purpose === "UNIFORM" && item.requiresLivePhoto && captureMethod !== "LIVE") {
            discardFiles(files)
            throw AppError.badRequest("This item requires a live camera photo, not a gallery upload")
        }

        if (purpose === "UNIFORM" && item.maxImageCount != null) {
            const existingCount = saved.length
            if (existingCount + files.length > item.maxImageCount) {
                discardFiles(files)
                const remaining = Math.max(item.maxImageCount - existingCount, 0)
                throw AppError.badRequest(
                    remaining > 0
                        ? `This item allows at most ${item.maxImageCount} photo(s) — only ${remaining} more can be uploaded`
                        : `This item already has the maximum of ${item.maxImageCount} photo(s)`,
                )
            }
        }

        const { fresh, already } = splitRepeatedUploads(files, await db.select().from(checklistInstanceItemSubmissionImages).where(and(
            eq(checklistInstanceItemSubmissionImages.submissionId, submission.id),
            eq(checklistInstanceItemSubmissionImages.purpose, purpose),
            eq(checklistInstanceItemSubmissionImages.uploadedBy, user.sub),
            gt(checklistInstanceItemSubmissionImages.createdAt, repeatWindowStart()),
        )))
        if (fresh.length === 0) return already
        await uprightAll(fresh.filter((f) => f.mimetype.startsWith("image/")).map((f) => f.path))

        const rows = fresh.map((file) => ({
            id: createId(),
            url: `/uploads/${UPLOAD_DIR}/${path.basename(file.path)}`,
            originalFilename: file.originalname,
            mimeType: file.mimetype,
            sizeBytes: file.size,
            captureMethod,
            purpose,
            submissionId: submission.id,
            uploadedBy: user.sub,
        }))
        await db.insert(checklistInstanceItemSubmissionImages).values(rows)
        void warmListVariants(rows.filter((r) => r.mimeType.startsWith("image/")).map((r) => r.url))
        const inserted = await db.select().from(checklistInstanceItemSubmissionImages).where(inArray(checklistInstanceItemSubmissionImages.id, rows.map((r) => r.id)))
        return [...already, ...inserted]
    },

    async remove(imageId: string, user: AccessTokenPayload) {
        const [image] = await db.select().from(checklistInstanceItemSubmissionImages).where(eq(checklistInstanceItemSubmissionImages.id, imageId)).limit(1)
        if (!image) throw AppError.notFound("Image not found")

        const [submission] = await db.select().from(checklistInstanceItemSubmissions).where(eq(checklistInstanceItemSubmissions.id, image.submissionId)).limit(1)
        if (submission) {
            const [item] = await db.select({ instanceId: checklistInstanceItems.instanceId }).from(checklistInstanceItems).where(eq(checklistInstanceItems.id, submission.itemId)).limit(1)
            if (!item) throw AppError.notFound("Checklist item not found")
            await assertCanAccess(item.instanceId, user)
            await assertPersonPhotosEditable(submission, item.instanceId)
            await assertSubmissionRunEditable(item.instanceId, user)
        }

        await db.delete(checklistInstanceItemSubmissionImages).where(eq(checklistInstanceItemSubmissionImages.id, imageId))
        removeUploadedFile(image.url)
        await auditService.record({
            entityType: "ChecklistInstanceItemSubmissionImage",
            entityId: imageId,
            action: "DELETE",
            actorId: user.sub,
            before: image,
        })
        return image
    },
}
