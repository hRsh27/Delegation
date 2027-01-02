import { z } from "zod"
import { CAPTURE_METHODS } from "../../db/schema/task.js"
import { TEAM_CHECK_IMAGE_PURPOSES } from "../../db/schema/checklistInstance.js"

export const setChecklistInstanceItemSubmissionDoneSchema = z.object({
    isDone: z.boolean(),
    notApplicable: z.boolean().optional(),
    remarks: z.string().trim().max(2000).optional(),
})

export const updateChecklistInstanceItemSubmissionAccessoriesSchema = z.object({
    accessories: z.array(z.object({ name: z.string().min(1), checked: z.boolean() })),
})

export const setChecklistInstanceItemSubmissionDressTypeSchema = z.object({
    dressTypeId: z.string().min(1).max(191).nullable(),
})

export const updateChecklistInstanceItemSubmissionRemarksSchema = z.object({
    remarks: z.string().max(2000).nullable(),
})

export const uploadChecklistInstanceItemSubmissionImageSchema = z.object({
    captureMethod: z.enum(CAPTURE_METHODS),
    purpose: z.enum(TEAM_CHECK_IMAGE_PURPOSES).default("UNIFORM"),
})

export type SetChecklistInstanceItemSubmissionDoneInput = z.infer<typeof setChecklistInstanceItemSubmissionDoneSchema>
export type UpdateChecklistInstanceItemSubmissionAccessoriesInput = z.infer<typeof updateChecklistInstanceItemSubmissionAccessoriesSchema>
export type UpdateChecklistInstanceItemSubmissionRemarksInput = z.infer<typeof updateChecklistInstanceItemSubmissionRemarksSchema>
export type UploadChecklistInstanceItemSubmissionImageInput = z.infer<typeof uploadChecklistInstanceItemSubmissionImageSchema>
