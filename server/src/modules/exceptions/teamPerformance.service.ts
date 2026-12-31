import { eq } from "drizzle-orm"
import { db } from "../../config/db.js"
import { departments, users } from "../../db/schema/core.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { AppError } from "../../utils/AppError.js"
import { isDepartmentHeadRole } from "../../utils/roles.js"
import { checklistReportService } from "../checklistReports/checklistReport.service.js"
import { countsIn } from "../departments/departmentTeams.js"
import { fullName, orgDay, scopeOf, userScope } from "./attention.service.js"
import { shapeTeams, teamWindows, type TeamPeriod } from "./teamPerformance.js"

export const teamPerformanceService = {
    /** How each department did over a week and a month, with its head and its people. A head sees their own team only. */
    async list(viewer: AccessTokenPayload, period: TeamPeriod) {
        const scope = scopeOf(viewer)
        if (!scope) throw AppError.forbidden()
        const today = orgDay(Date.now())
        // The whole week and month, as By checklist has them, so one filled ahead of its day counts in both.
        const windows = teamWindows(period, today)
        const [reports, rows] = await Promise.all([
            checklistReportService.buildWindows(viewer, { groupBy: "both" }, [windows.week, windows.month]),
            db
                .select({ id: users.id, firstName: users.firstName, lastName: users.lastName, avatarUrl: users.avatarUrl, role: users.role, departmentId: departments.id, reportsToId: departments.reportsToId })
                .from(users)
                .leftJoin(departments, eq(departments.id, users.departmentId))
                .where(userScope(scope)),
        ])
        const [week, month] = reports
        const people = rows.map((p) => {
            const teamId = p.departmentId ? countsIn({ id: p.departmentId, reportsToId: p.reportsToId }, { departmentId: scope.departmentId }) : null
            // The head of a department that reports to another is one of that team's people, not its head.
            return { userId: p.id, name: fullName(p), avatarUrl: p.avatarUrl, teamId, isHead: isDepartmentHeadRole(p.role) && !!teamId && teamId === p.departmentId }
        })
        return { today, period, windows, teams: shapeTeams(week!, month!, people) }
    },
}
