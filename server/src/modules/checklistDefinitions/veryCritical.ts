/** Store and shutter checklists start out very critical. The same words migration 0149 used for the checklists that were there. */
const STORE_OR_SHUTTER = /shutter|\bstore/i

export const startsVeryCritical = (name: string, scoringMode: string | undefined): boolean =>
    (scoringMode ?? "RULE") === "RULE" && STORE_OR_SHUTTER.test(name)
