import { Router } from "express"
import { authenticate, requireRole } from "../../middleware/auth/auth.js"
import { dressTypeController } from "./dressType.controller.js"

export const dressTypeRouter = Router()
dressTypeRouter.use(authenticate, requireRole("ADMIN", "PC"))
dressTypeRouter.get("/", dressTypeController.list)
dressTypeRouter.get("/overview", dressTypeController.overview)
dressTypeRouter.post("/", dressTypeController.create)
dressTypeRouter.patch("/people", dressTypeController.changePeople)
dressTypeRouter.patch("/:id", dressTypeController.update)
dressTypeRouter.delete("/:id", dressTypeController.remove)
