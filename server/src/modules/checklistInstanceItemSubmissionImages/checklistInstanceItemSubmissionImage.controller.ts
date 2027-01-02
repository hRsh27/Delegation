import type { Request, Response } from "express"
import { checklistInstanceItemSubmissionImageService } from "./checklistInstanceItemSubmissionImage.service.js"
import { uploadChecklistInstanceItemSubmissionImageSchema } from "../checklistInstanceItemSubmissions/checklistInstanceItemSubmission.validation.js"
import { rotateChecklistPhoto, rotatePhotoSchema } from "../checklistInstanceImages/photoRotation.js"
import { asyncHandler } from "../../utils/asyncHandler.js"
import { routeParam } from "../../utils/routeParam.js"

export const checklistInstanceItemSubmissionImageController = {
    upload: asyncHandler(async (req: Request, res: Response) => {
        const { captureMethod, purpose } = uploadChecklistInstanceItemSubmissionImageSchema.parse(req.body)
        const files = (req.files as Express.Multer.File[]) ?? []
        const images = await checklistInstanceItemSubmissionImageService.upload(routeParam(req, "id"), files, captureMethod, purpose, req.user!)
        res.status(201).json({ success: true, data: images })
    }),

    rotate: asyncHandler(async (req: Request, res: Response) => {
        const { quarterTurns } = rotatePhotoSchema.parse(req.body)
        const image = await rotateChecklistPhoto("ChecklistInstanceItemSubmissionImage", routeParam(req, "id"), quarterTurns, req.user!)
        res.json({ success: true, data: image })
    }),

    remove: asyncHandler(async (req: Request, res: Response) => {
        await checklistInstanceItemSubmissionImageService.remove(routeParam(req, "id"), req.user!)
        res.json({ success: true, data: { deleted: true } })
    }),
}
