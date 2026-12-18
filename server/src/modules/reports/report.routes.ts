import { Router } from "express";
import { authenticate, requireRole } from "../../middleware/auth/auth.js";
import { BI_ROLES } from "../../utils/biScope.js";
import { reportController } from "./report.controller.js";

export const reportRouter = Router();

reportRouter.use(authenticate);
reportRouter.get("/approval-tat", requireRole(...BI_ROLES), reportController.approvalTat);
reportRouter.use(requireRole("ADMIN", "PC"));

reportRouter.get("/overdue-snapshot", reportController.overdueSnapshot);
reportRouter.get("/tickets/export", reportController.exportTickets);
reportRouter.get("/tasks/export", reportController.exportTasks);
reportRouter.get("/checklists/export", reportController.exportChecklists);
reportRouter.get("/department/export", reportController.exportDepartmentReport);
