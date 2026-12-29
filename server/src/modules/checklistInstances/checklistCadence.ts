import { and, eq, inArray, ne, type AnyColumn, type SQL } from "drizzle-orm"
import type { ChecklistRecurrence } from "../../db/schema/checklistDefinition.js"

/** The tabs on the checklist lists: how often they repeat, then Audit. Twice-weekly runs sit under Weekly and twice-monthly under Monthly. */
export const CHECKLIST_CADENCES = ["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "YEARLY", "AUDIT"] as const
export type ChecklistCadence = (typeof CHECKLIST_CADENCES)[number]

export const CADENCE_RECURRENCES: Readonly<Record<Exclude<ChecklistCadence, "AUDIT">, readonly ChecklistRecurrence[]>> = {
    DAILY: ["DAILY"],
    WEEKLY: ["WEEKLY", "TWICE_WEEKLY"],
    MONTHLY: ["MONTHLY", "TWICE_MONTHLY"],
    QUARTERLY: ["QUARTERLY"],
    YEARLY: ["YEARLY"],
}

/** What a tab lists. Audit takes every audit, however often it repeats; the others take checklists only, by how often. */
export const inCadence = (table: { recurrence: AnyColumn; scoringMode: AnyColumn }, cadence: ChecklistCadence): SQL =>
    cadence === "AUDIT"
        ? eq(table.scoringMode, "POINTS")
        : and(ne(table.scoringMode, "POINTS"), inArray(table.recurrence, [...CADENCE_RECURRENCES[cadence]]))!

export const parseCadence = (value: unknown): ChecklistCadence | undefined =>
    typeof value === "string" && (CHECKLIST_CADENCES as readonly string[]).includes(value) ? (value as ChecklistCadence) : undefined
