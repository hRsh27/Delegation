import { inUse, isList, nameKey } from "./dressTypeOverview.js"
import type { TeamCheck } from "./teamChecks.js"

export type PlacedPersonId = { id: string; storeId: string | null }

export type ListChange = {
    check: TeamCheck
    /** People to add to, and take off, the ones picked by name. */
    pick: string[]
    unpick: string[]
    /** The whole new list of people left out. */
    leftOut: string[]
}

/** The questions a list lives on today. */
export const questionsOf = (checks: readonly TeamCheck[], key: string): readonly TeamCheck[] =>
    inUse(checks.filter((check) => isList(check) && nameKey(check.label) === key))

/** Someone an occupation already brings in needs no name of their own; taking them off means leaving them out. */
const changeOf = (check: TeamCheck, join: readonly string[], leave: readonly string[]): ListChange | null => {
    const pick = join.filter((id) => !check.pickedIds.includes(id) && !check.followedIds.includes(id))
    const unpick = check.pickedIds.filter((id) => leave.includes(id))
    const back = check.leftOut.filter((id) => join.includes(id))
    const out = check.followedIds.filter((id) => leave.includes(id) && !check.leftOut.includes(id))
    if (![pick, unpick, back, out].some((ids) => ids.length)) return null
    return { check, pick, unpick, leftOut: [...check.leftOut.filter((id) => !back.includes(id)), ...out] }
}

/**
 * What changes on the audits when people join and leave a list. A person joins it on every audit of their store.
 * With onlyHere they also come off the other lists of those audits, so nobody is checked for two uniforms.
 */
export const planListChange = (
    checks: readonly TeamCheck[],
    key: string,
    { join, leave, onlyHere }: { join: readonly PlacedPersonId[]; leave: readonly string[]; onlyHere: boolean },
): ListChange[] => {
    const questions = questionsOf(checks, key)
    return questions.flatMap((question) => {
        const joining = join.filter((p) => p.storeId && question.storeIds.includes(p.storeId)).map((p) => p.id)
        const others = onlyHere
            ? checks.filter((c) => c.audit.id === question.audit.id && isList(c) && nameKey(c.label) !== key).map((c) => changeOf(c, [], joining))
            : []
        return [changeOf(question, joining, leave), ...others].filter((change) => change !== null)
    })
}
