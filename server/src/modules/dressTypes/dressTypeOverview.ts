import type { Gender } from "../../db/schema/core.js"

export type DressTypeRow = { id: string; name: string; gender: Gender | null; isActive: boolean; peopleCount: number; auditQuestionCount: number }

export type DressPerson = { id: string; name: string; gender: Gender | null; occupation: string | null; store: string | null }

/** One uniform question of an audit: its name, what to tick, and who it checks. */
export type UniformQuestion = {
    label: string
    items: readonly string[]
    /** The items of each dress type that has a list of its own on this question. */
    itemsByType: Readonly<Record<string, readonly string[]>>
    people: readonly DressPerson[]
    audit: { id: string; name: string; isActive: boolean }
    /** An audit's own list is a dress type by itself. A plain checklist's team check is not. */
    isUniformList: boolean
}

export type DressTypeOverview = DressTypeRow & {
    /** AUDIT: it comes from a uniform audit and is changed there. */
    source: "TYPE" | "AUDIT"
    items: string[]
    people: DressPerson[]
    audits: UniformQuestion["audit"][]
}

const nameKey = (name: string) => name.trim().replace(/\s+/g, " ").toLowerCase()

/** The first of each, whatever its capitals. */
const uniqueBy = <T>(rows: readonly T[], key: (row: T) => string): T[] => {
    const first = new Map<string, T>()
    for (const row of rows) if (!first.has(key(row))) first.set(key(row), row)
    return [...first.values()]
}

/** A paused audit only speaks for a list that no running audit has. */
const inUse = (questions: readonly UniformQuestion[]) => {
    const running = questions.filter((q) => q.audit.isActive)
    return running.length ? running : questions
}

const details = (items: readonly string[], people: readonly DressPerson[], audits: readonly UniformQuestion["audit"][]) => ({
    items: uniqueBy(items, nameKey),
    people: uniqueBy(people, (p) => p.id).sort((a, b) => a.name.localeCompare(b.name)),
    audits: uniqueBy(audits, (a) => a.id),
})

/** Men or women only when everyone checked is. */
const sharedGender = (people: readonly DressPerson[]): Gender | null => {
    const gender = people[0]?.gender ?? null
    return people.every((p) => p.gender === gender) ? gender : null
}

/** Every dress type with its list and people: the ones added by hand, and the lists the uniform audits already have. Same name, one entry. */
export const dressTypeOverview = (
    types: readonly DressTypeRow[],
    holders: ReadonlyMap<string, readonly DressPerson[]>,
    questions: readonly UniformQuestion[],
): DressTypeOverview[] => {
    const lists = new Map<string, UniformQuestion[]>()
    for (const question of questions) {
        if (!question.isUniformList || !question.items.length) continue
        const key = nameKey(question.label)
        lists.set(key, [...(lists.get(key) ?? []), question])
    }

    const own = types.map((type): DressTypeOverview => {
        const key = nameKey(type.name)
        const named = lists.get(key) ?? []
        lists.delete(key)
        const using = questions.filter((q) => q.itemsByType[type.id]?.length)
        const namedNow = inUse(named)
        return {
            ...type,
            source: "TYPE",
            ...details(
                [...inUse(using).flatMap((q) => q.itemsByType[type.id] ?? []), ...namedNow.flatMap((q) => q.items)],
                [...(holders.get(type.id) ?? []), ...namedNow.flatMap((q) => q.people)],
                [...using, ...named].map((q) => q.audit),
            ),
        }
    })

    const fromAudits = [...lists].map(([key, list]): DressTypeOverview => {
        const now = inUse(list)
        const found = details(now.flatMap((q) => q.items), now.flatMap((q) => q.people), list.map((q) => q.audit))
        return {
            id: `audit:${key}`,
            name: list[0]!.label.trim(),
            gender: sharedGender(found.people),
            isActive: list.some((q) => q.audit.isActive),
            peopleCount: found.people.length,
            auditQuestionCount: list.length,
            source: "AUDIT",
            ...found,
        }
    })

    return [...own, ...fromAudits].sort((a, b) => a.name.localeCompare(b.name))
}
