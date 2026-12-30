import type { Request, Response } from "express"
import { dressTypeService } from "./dressType.service.js"
import { changeDressTypePeople } from "./dressTypePeople.service.js"
import { changeDressTypePeopleSchema, createDressTypeSchema, updateDressTypeSchema } from "./dressType.validation.js"
import { asyncHandler } from "../../utils/asyncHandler.js"
import { routeParam } from "../../utils/routeParam.js"

export const dressTypeController = {
    list: asyncHandler(async (_req: Request, res: Response) => {
        res.json({ success: true, data: await dressTypeService.list() })
    }),

    overview: asyncHandler(async (_req: Request, res: Response) => {
        res.json({ success: true, data: await dressTypeService.overview() })
    }),

    create: asyncHandler(async (req: Request, res: Response) => {
        const input = createDressTypeSchema.parse(req.body)
        res.status(201).json({ success: true, data: await dressTypeService.create(input, req.user!.sub) })
    }),

    update: asyncHandler(async (req: Request, res: Response) => {
        const input = updateDressTypeSchema.parse(req.body)
        res.json({ success: true, data: await dressTypeService.update(routeParam(req, "id"), input, req.user!.sub) })
    }),

    changePeople: asyncHandler(async (req: Request, res: Response) => {
        const input = changeDressTypePeopleSchema.parse(req.body)
        res.json({ success: true, data: await changeDressTypePeople(input, { id: req.user!.sub, role: req.user!.role }) })
    }),

    remove: asyncHandler(async (req: Request, res: Response) => {
        await dressTypeService.remove(routeParam(req, "id"), req.user!.sub)
        res.json({ success: true })
    }),
}
