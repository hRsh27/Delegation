import { and, eq, inArray, isNull, or, sql, type SQL } from "drizzle-orm"
import { db } from "../../config/db.js"
import { env } from "../../config/env.js"
import {
    checklistDefinitionAssignees,
    checklistDefinitions,
    checklistInstanceAssignees,
    checklistInstances,
    departments,
    stores,
    users,
} from "../../db/schema/index.js"
import type { ChecklistRecurrence } from "../../db/schema/checklistDefinition.js"
import type { AccessTokenPayload } from "../../middleware/auth/auth.js"
import { AppError } from "../../utils/AppError.js"
import { dueDaysBetween, openCyclesBetween } from "../../utils/period.js"
import { staysOpenFor } from "../checklistDefinitions/lateWindow.js"
import { CADENCE_RECURRENCES } from "../checklistInstances/checklistCadence.js"
import { parentNotDeletedExpr } from "../checklistInstances/checklistInstance.service.js"
import { missedFromPastDayExpr, runDeadlineSql } from "../checklistInstances/checklistMissedRun.js"
import { loadFullHolidays } from "../scores/offDayRules.js"
import { isPastEndDate } from "../scores/workingDayRules.js"
import { countsInScoresSql, filledSql, fullName, orgDay, scopeOf, userScope } from "./attention.service.js"
import { RING_CADENCES, ringStateOf, ringWindows, tallyRings, type RingCadence, type RingFact, type RingWindow } from "./fillRings.js"

type Windows = Record<RingCadence, RingWindow>
type RunFact = RingFact & { definitionId: string }

const CADENCE_OF = new Map<ChecklistRecurrence, RingCadence>(
    RING_CADENCES.flatMap((cadence) => CADENCE_RECURRENCES[cadence].map((recurrence) => [recurrence, cadence] as const)),
)
const DATED_RECURRENCES = [...CADENCE_OF].filter(([, cadence]) => cadence !== "DAILY").map(([recurrence]) => recurrence)

const dueWithin = ({ from, to }: RingWindow): SQL =>
    sql`(${runDeadlineSql} > TIMESTAMP(${from}) AND ${runDeadlineSql} <= TIMESTAMP(DATE_ADD(${to}, INTERVAL 1 DAY)))`

/** One checklist filled across a whole exhibition is there on each of its days, not only on the last. */
const coversDay = (day: string): SQL => sql`(
    TIMESTAMPDIFF(HOUR, ${checklistInstances.periodStart}, ${checklistInstances.periodEnd}) > 24
    AND ${checklistInstances.periodStart} <= TIMESTAMP(${day})
    AND ${runDeadlineSql} > TIMESTAMP(${day})
)`

const inRing = (cadence: RingCadence, window: RingWindow): SQL | undefined => and(
    inArray(checklistInstances.recurrence, [...CADENCE_RECURRENCES[cadence]]),
    cadence === "DAILY" ? or(dueWithin(window), coversDay(window.from)) : dueWithin(window),
)

const loadRuns = async (where: SQL | undefined, windows: Windows): Promise<RunFact[]> => {
    const rows = await db
        .select({
            userId: checklistInstanceAssignees.userId,
            definitionId: checklistInstances.definitionId,
            name: checklistInstances.title,
            recurrence: checklistInstances.recurrence,
            dueOn: sql<string>`DATE_FORMAT(DATE_SUB(${runDeadlineSql}, INTERVAL 1 SECOND), '%Y-%m-%d')`,
            missed: sql<number>`CASE WHEN ${missedFromPastDayExpr} THEN 1 ELSE 0 END`,
            filled: sql<number>`CASE WHEN ${filledSql} THEN 1 ELSE 0 END`,
        })
        .from(checklistInstanceAssignees)
        .innerJoin(checklistInstances, eq(checklistInstances.id, checklistInstanceAssignees.instanceId))
        .innerJoin(users, eq(users.id, checklistInstanceAssignees.userId))
        .where(and(
            // Far enough back for a run that lasts a whole exhibition.
            sql`${checklistInstances.periodStart} >= DATE_SUB(TIMESTAMP(${windows.QUARTERLY.from}), INTERVAL 400 DAY)`,
            or(...RING_CADENCES.map((cadence) => inRing(cadence, windows[cadence]))),
            parentNotDeletedExpr,
            countsInScoresSql,
            where,
        ))
    return rows.flatMap(({ recurrence, missed, filled, ...row }) => {
        const cadence = CADENCE_OF.get(recurrence)
        return cadence ? [{ ...row, cadence, state: ringStateOf({ missed: Number(missed) > 0, filled: Number(filled) > 0 }) }] : []
    })
}

const isSunday = (day: string) => new Date(`${day}T00:00:00.000Z`).getUTCDay() === 0

/**
 * Checklists due later in the period that have not opened yet. A run is only made once it opens, so without these a
 * monthly checklist due on the 28th would read as "nothing due" on the 5th.
 */
const loadUnopened = async (where: SQL | undefined, windows: Windows, today: string, runs: readonly RunFact[]): Promise<RingFact[]> => {
    const lastDay = [windows.WEEKLY.to, windows.MONTHLY.to, windows.QUARTERLY.to].reduce((a, b) => (a > b ? a : b))
    if (lastDay <= today) return []
    const [rows, holidays] = await Promise.all([
        db.select({
            userId: checklistDefinitionAssignees.userId,
            definitionId: checklistDefinitions.id,
            name: checklistDefinitions.name,
            recurrence: checklistDefinitions.recurrence,
            startDate: checklistDefinitions.startDate,
            endDate: checklistDefinitions.endDate,
            occurrenceDays: checklistDefinitions.occurrenceDays,
            staysOpen: checklistDefinitions.staysOpen,
        })
            .from(checklistDefinitionAssignees)
            .innerJoin(checklistDefinitions, eq(checklistDefinitions.id, checklistDefinitionAssignees.definitionId))
            .innerJoin(users, eq(users.id, checklistDefinitionAssignees.userId))
            .where(and(
                eq(checklistDefinitions.isActive, true),
                isNull(checklistDefinitions.deletedAt),
                eq(checklistDefinitions.scoringMode, "RULE"),
                inArray(checklistDefinitions.recurrence, DATED_RECURRENCES),
                where,
            )),
        loadFullHolidays(today, lastDay),
    ])
    const holidayDates = new Set(holidays.map((h) => h.date))
    const made = new Set(runs.map((r) => `${r.definitionId}|${r.dueOn}`))
    const dueDays = new Map<string, string[]>()
    const dueDaysOf = (row: (typeof rows)[number], window: RingWindow): string[] => {
        const known = dueDays.get(row.definitionId)
        if (known) return known
        const offset = env.CHECKLIST_TIMEZONE_OFFSET_MINUTES
        const open = staysOpenFor(row.recurrence, row)
        const days = (open
            ? openCyclesBetween(row.recurrence, row.startDate, offset, window.from, window.to).map((c) => c.dueOn)
            : dueDaysBetween(row.recurrence, row.startDate, offset, row.occurrenceDays ?? null, window.from, window.to)
                .filter((day) => !isSunday(day) && !holidayDates.has(day)))
            .filter((day) => day > today && !isPastEndDate(new Date(day), row.endDate) && !made.has(`${row.definitionId}|${day}`))
        dueDays.set(row.definitionId, days)
        return days
    }
    return rows.flatMap((row) => {
        const cadence = CADENCE_OF.get(row.recurrence)
        if (!cadence || windows[cadence].to <= today) return []
        return dueDaysOf(row, windows[cadence]).map((dueOn): RingFact => ({ userId: row.userId, cadence, name: row.name, dueOn, state: "pending" }))
    })
}

export const fillRingsService = {
    /** Who has filled their daily, weekly, monthly and quarterly checklists, for the periods around one day. */
    async list(viewer: AccessTokenPayload, day: string | undefined, filter: { departmentId?: string; storeId?: string } = {}) {
        const scope = scopeOf(viewer, filter)
        if (!scope) throw AppError.forbidden()
        const today = orgDay(Date.now())
        const on = day && day < today ? day : today
        const windows = ringWindows(on)
        const where = userScope(scope)
        const [people, runs] = await Promise.all([
            db
                .select({ id: users.id, firstName: users.firstName, lastName: users.lastName, avatarUrl: users.avatarUrl, departmentName: departments.name, storeName: stores.name })
                .from(users)
                .leftJoin(departments, eq(departments.id, users.departmentId))
                .leftJoin(stores, eq(stores.id, users.storeId))
                .where(where),
            loadRuns(where, windows),
        ])
        const rings = tallyRings([...runs, ...await loadUnopened(where, windows, today, runs)])
        return {
            on,
            today,
            windows,
            people: people
                .flatMap((p) => {
                    const own = rings.get(p.id)
                    return own ? [{ userId: p.id, name: fullName(p), avatarUrl: p.avatarUrl, departmentName: p.departmentName, storeName: p.storeName, rings: own }] : []
                })
                .sort((a, b) => a.name.localeCompare(b.name)),
        }
    },
}
