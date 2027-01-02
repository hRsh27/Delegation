import { and, eq, gte, inArray, lte } from "drizzle-orm"
import { db } from "../../config/db.js"
import { personLeaves } from "../../db/schema/core.js"
import { joinDayParts, type DayPart } from "./dayPart.js"

/** The part of a day each person has approved leave for. People who work all day are left out. */
export const leavePartsOn = async (dateStr: string, userIds: string[]): Promise<Map<string, DayPart>> => {
    const parts = new Map<string, DayPart>()
    if (!userIds.length) return parts
    const rows = await db.select({ userId: personLeaves.userId, dayPart: personLeaves.dayPart }).from(personLeaves)
        .where(and(inArray(personLeaves.userId, userIds), eq(personLeaves.status, "APPROVED"), lte(personLeaves.startDate, dateStr), gte(personLeaves.endDate, dateStr)))
    for (const { userId, dayPart } of rows) parts.set(userId, joinDayParts(parts.get(userId), dayPart)!)
    return parts
}

/** Everyone who is away for the whole day. Someone off for half of it still works, so they are not here. */
export const leaveUserIdsOn = async (dateStr: string, userIds: string[]): Promise<Set<string>> =>
    new Set([...await leavePartsOn(dateStr, userIds)].flatMap(([userId, part]) => (part === "FULL" ? [userId] : [])))
