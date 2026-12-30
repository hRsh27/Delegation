import { and, gte, lt, sql } from "drizzle-orm"
import { env } from "../../config/env.js"
import { checklistInstances } from "../../db/schema/index.js"
import { addDays, asOrgDay } from "./checklistReportRange.js"

const SENT_DAY = sql`TIMESTAMP(DATE(DATE_ADD(${checklistInstances.submittedAt}, INTERVAL ${env.CHECKLIST_TIMEZONE_OFFSET_MINUTES} MINUTE)))`
const SENT_EARLY = sql`COALESCE(${SENT_DAY} < ${checklistInstances.periodStart}, FALSE)`
const LAST_DAY = sql`DATE_SUB(${checklistInstances.periodEnd}, INTERVAL 1 DAY)`

/** The day an audit belongs to: its due day, or the day it was sent in when that came first. */
export const AUDIT_DAY = sql`CASE WHEN ${SENT_EARLY} THEN ${SENT_DAY} ELSE ${checklistInstances.periodStart} END`

/** The audits that fall in these days, either end left open. */
export const auditInDays = ({ from, to }: { from?: string; to?: string }) => and(
    from ? gte(sql`CASE WHEN ${SENT_EARLY} THEN ${SENT_DAY} ELSE ${LAST_DAY} END`, `${asOrgDay(from)} 00:00:00`) : undefined,
    to ? lt(AUDIT_DAY, `${addDays(asOrgDay(to), 1)} 00:00:00`) : undefined,
)
