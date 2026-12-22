import { Router } from "express";
import { notificationController } from "./notification.controller.js";
import { authenticate } from "../../middleware/auth/auth.js";

export const notificationRouter = Router()
notificationRouter.post("/push/renew", notificationController.pushRenew)
notificationRouter.use(authenticate)

notificationRouter.get("/push", notificationController.pushStatus)
notificationRouter.post("/push/subscribe", notificationController.pushSubscribe)
notificationRouter.post("/push/unsubscribe", notificationController.pushUnsubscribe)
notificationRouter.post("/push/app", notificationController.pushRegisterApp)
notificationRouter.post("/push/app/remove", notificationController.pushRemoveApp)
notificationRouter.get("/preferences", notificationController.getPreferences)
notificationRouter.put("/preferences", notificationController.savePreferences)
notificationRouter.patch("/unread", notificationController.markUnread)
notificationRouter.get("/", notificationController.list);
notificationRouter.get("/unread-count", notificationController.unreadCount)
notificationRouter.patch("/:id/read", notificationController.markRead)
notificationRouter.patch("/read-all", notificationController.markAllRead)