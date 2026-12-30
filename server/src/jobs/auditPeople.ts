import { and, asc, eq, inArray, ne } from "drizzle-orm"
import { db } from "../config/db.js"
import { occupations, users } from "../db/schema/index.js"

export type PlacedPerson = { id: string; storeId: string | null }

const nameKey = (name: string) => name.trim().toLowerCase()

/** Active people of these stores by occupation name. Departments keep their own lists, so the name is what they share. */
export const loadPeopleByOccupation = async (storeIds: string[], names: string[]): Promise<Map<string, PlacedPerson[]>> => {
    const byName = new Map<string, PlacedPerson[]>()
    if (!storeIds.length || !names.length) return byName
    const wanted = new Set(names.map(nameKey))
    const rows = await db.select({ id: users.id, storeId: users.storeId, occupation: occupations.name }).from(users)
        .innerJoin(occupations, eq(occupations.id, users.occupationId))
        .where(and(eq(users.isActive, true), ne(users.role, "OWNER"), inArray(users.storeId, storeIds)))
        .orderBy(asc(users.firstName), asc(users.lastName), asc(users.id))
    for (const { occupation, ...person } of rows) {
        const key = nameKey(occupation)
        if (wanted.has(key)) byName.set(key, [...(byName.get(key) ?? []), person])
    }
    return byName
}

/** Who a team check looks at: the people picked by name, then everyone in these stores with one of its occupations, except those left out. */
export const peopleToCheck = (
    picked: readonly PlacedPerson[],
    names: readonly string[] | null,
    byOccupation: ReadonlyMap<string, readonly PlacedPerson[]>,
    storeIds: readonly string[],
    leftOut: readonly string[] | null = null,
): PlacedPerson[] => {
    const following = (names ?? []).flatMap((name) => byOccupation.get(nameKey(name)) ?? []).filter((p) => p.storeId && storeIds.includes(p.storeId) && !leftOut?.includes(p.id))
    return [...new Map([...picked, ...following].map((p) => [p.id, p])).values()]
}

/**
 * The people one store's copy checks. Someone whose store has an auditor of its own is checked there and nowhere else;
 * everyone else stays on every copy, so nobody goes unchecked when one auditor covers several stores.
 */
export const checkedAtStore = (people: readonly PlacedPerson[], storeId: string, auditorStoreIds: readonly string[]): PlacedPerson[] =>
    people.filter((p) => !p.storeId || p.storeId === storeId || !auditorStoreIds.includes(p.storeId))
