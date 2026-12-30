import { inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import type { Gender } from "../../db/schema/core.js"
import { checklistDefinitionItems } from "../../db/schema/index.js"

/** The lists of things a team check looks for. */
export type AuditLists = Pick<typeof checklistDefinitionItems.$inferSelect, "accessories" | "accessoriesFemale" | "accessoriesMale" | "accessoriesByType">

export type PersonLook = { gender: Gender | null; dressTypeId: string | null }

/** The list a person is checked against: their dress type's, then women's or men's, then the one for everyone. */
export const accessoriesForPerson = (item: AuditLists, person: PersonLook): string[] => {
    const byType = person.dressTypeId ? item.accessoriesByType?.[person.dressTypeId] : null
    if (Array.isArray(byType) && byType.length) return byType
    const specific = person.gender === "FEMALE" ? item.accessoriesFemale : person.gender === "MALE" ? item.accessoriesMale : null
    return specific?.length ? specific : (item.accessories ?? [])
}

/** A person's items in the order the builder lists them. Items the list no longer has go last, by name. */
export const inListOrder = <T extends { name: string }>(rows: readonly T[], names: readonly string[]): T[] => {
    const place = new Map(names.map((name, index) => [name, index]))
    const at = (row: T) => place.get(row.name) ?? names.length
    return [...rows].sort((a, b) => at(a) - at(b) || a.name.localeCompare(b.name))
}

export const loadAuditLists = async (definitionItemIds: readonly (string | null)[]): Promise<Map<string, AuditLists>> => {
    const ids = [...new Set(definitionItemIds.filter((id): id is string => !!id))]
    if (!ids.length) return new Map()
    const rows = await db.select({
        id: checklistDefinitionItems.id,
        accessories: checklistDefinitionItems.accessories,
        accessoriesFemale: checklistDefinitionItems.accessoriesFemale,
        accessoriesMale: checklistDefinitionItems.accessoriesMale,
        accessoriesByType: checklistDefinitionItems.accessoriesByType,
    }).from(checklistDefinitionItems).where(inArray(checklistDefinitionItems.id, ids))
    return new Map(rows.map((row) => [row.id, row]))
}
