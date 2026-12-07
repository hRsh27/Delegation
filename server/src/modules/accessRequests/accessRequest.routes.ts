import { Router } from "express"
import { authenticate, requireRole } from "../../middleware/auth/auth.js"
import { asyncHandler } from "../../utils/asyncHandler.js"
import { routeParam } from "../../utils/routeParam.js"
import { accessRequestService } from "./accessRequest.service.js"
import { approveAccessSchema, declineAccessSchema, listAccessQuerySchema } from "./accessRequest.validation.js"

export const accessRequestRouter = Router()
accessRequestRouter.use(authenticate, requireRole("ADMIN"))

accessRequestRouter.get("/", asyncHandler(async (req, res) => {
    const { status } = listAccessQuerySchema.parse(req.query)
    res.json({ success: true, data: await accessRequestService.list(status) })
}))

accessRequestRouter.get("/count", asyncHandler(async (_req, res) => {
    res.json({ success: true, data: { pending: await accessRequestService.pendingCount() } })
}))

accessRequestRouter.post("/:id/approve", asyncHandler(async (req, res) => {
    const input = approveAccessSchema.parse(req.body)
    res.json({ success: true, data: await accessRequestService.approve(routeParam(req, "id"), input, req.user!.sub) })
}))

accessRequestRouter.post("/:id/decline", asyncHandler(async (req, res) => {
    const { note } = declineAccessSchema.parse(req.body ?? {})
    await accessRequestService.decline(routeParam(req, "id"), note, req.user!.sub)
    res.json({ success: true })
}))
