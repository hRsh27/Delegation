import { and, eq, isNull, notInArray } from "drizzle-orm"
import { z } from "zod"
import { db } from "../../config/db.js"
import { env } from "../../config/env.js"
import { checklistDefinitionAssignees, checklistDefinitions } from "../../db/schema/index.js"
import { dueDaysBetween } from "../../utils/period.js"

const MAX_RANGE_DAYS = 62
const DAY_MS = 86_400_000

const dayKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD")

export const dueDatesQuerySchema = z.object({ from: dayKey, to: dayKey }).refine(
    ({ from, to }) => from <= to && (Date.parse(to) - Date.parse(from)) / DAY_MS <= MAX_RANGE_DAYS,
    { message: `Pick a range of at most ${MAX_RANGE_DAYS} days`, path: ["to"] },
)

export const myDueDates = async (userId: string, from: string, to: string) => {
    const rows = await db.select({
        id: checklistDefinitions.id,
        name: checklistDefinitions.name,
        recurrence: checklistDefinitions.recurrence,
        startDate: checklistDefinitions.startDate,
        occurrenceDays: checklistDefinitions.occurrenceDays,
        earlyDays: checklistDefinitions.earlyDays,
        lateDays: checklistDefinitions.lateDays,
    })
        .from(checklistDefinitions)
        .innerJoin(checklistDefinitionAssignees, and(eq(checklistDefinitionAssignees.definitionId, checklistDefinitions.id), eq(checklistDefinitionAssignees.userId, userId)))
        .where(and(
            eq(checklistDefinitions.isActive, true),
            isNull(checklistDefinitions.deletedAt),
            notInArray(checklistDefinitions.recurrence, ["DAILY", "ONE_TIME"]),
        ))
    return rows.flatMap((row) =>
        dueDaysBetween(row.recurrence, row.startDate, env.CHECKLIST_TIMEZONE_OFFSET_MINUTES, row.occurrenceDays ?? null, from, to)
            .map((dueOn) => ({ definitionId: row.id, name: row.name, recurrence: row.recurrence, dueOn, earlyDays: row.earlyDays, lateDays: row.lateDays })))
        .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.name.localeCompare(b.name))
}
