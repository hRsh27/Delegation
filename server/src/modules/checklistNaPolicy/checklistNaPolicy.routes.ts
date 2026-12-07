import { Router, type Request, type Response } from "express"
import { authenticate, requireRole } from "../../middleware/auth/auth.js"
import { asyncHandler } from "../../utils/asyncHandler.js"
import { checklistNaPolicyService } from "./checklistNaPolicy.service.js"
import { updateNaPolicySchema } from "./checklistNaPolicy.validation.js"

export const checklistNaPolicyRouter = Router()

checklistNaPolicyRouter.use(authenticate)

checklistNaPolicyRouter.put("/", requireRole("ADMIN", "PC"), asyncHandler(async (req: Request, res: Response) => {
    const input = updateNaPolicySchema.parse(req.body)
    res.json({ success: true, data: await checklistNaPolicyService.update(input, req.user!.sub) })
}))
