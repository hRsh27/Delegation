import type { ExhibitionRange } from "../scores/workingDayRules.js"

export type RevisionGroup = "setup" | "questions" | "people"
export type RevisionPart = { label: string; from: string | null; to: string | null }
export type RevisionChange = {
    group: RevisionGroup
    kind: "added" | "removed" | "changed"
    label: string
    from?: string | null
    to?: string | null
    /** The stores or people that were added or removed. */
    names?: string[]
    /** What changed inside one question. */
    parts?: RevisionPart[]
}

/** A checklist as the audit log stored it. Older rows can lack fields that were added to the app later. */
export type RevisionSnapshot = Record<string, unknown>
type NameOf = (id: string) => string
type Field = { key: string; label: string; format: (value: unknown, row: RevisionSnapshot, nameOf: NameOf) => string | null }

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

const RECURRENCE: Record<string, string> = {
    DAILY: "Daily", TWICE_WEEKLY: "Twice a week", WEEKLY: "Weekly", TWICE_MONTHLY: "Twice a month",
    MONTHLY: "Monthly", QUARTERLY: "Quarterly", YEARLY: "Yearly", ONE_TIME: "One-time",
}
const COPIES: Record<string, string> = { SHARED: "One shared", PER_DEPARTMENT: "Per department", PER_USER: "Per person" }
const SCORING: Record<string, string> = { RULE: "Good answers", POINTS: "Points out of 100" }
const EXHIBITION_RESET: Record<string, string> = { EXHIBITION: "Once per exhibition", DAILY: "Fresh every day" }
const ITEM_TYPE: Record<string, string> = {
    YES_NO: "Yes / No", PASS_FAIL: "Pass / Fail", MULTIPLE_CHOICE: "Multiple choice", DROPDOWN: "Dropdown", TEXT_BOX: "Text answer",
    NUMBER_ENTRY: "Number", DATE_TIME: "Date & time", RATING: "Rating", VIDEO_UPLOAD: "Video", SIGNATURE: "Signature",
    DUAL_SIGNATURE: "Two signatures", QR_SCAN: "QR / barcode", GPS: "Location", CASH_TALLY: "Cash tally", AUDIT: "Audit",
}
const ACTION: Record<string, string> = { REQUIRE_PHOTO: "Photo", ASK_REASON: "Reason", CREATE_ISSUE: "Raise issue", NOTIFY_AREA_MANAGER: "Alert manager" }
const FIXED_ANSWER: Record<string, string> = { YES: "Yes", NO: "No", PASS: "Pass", FAIL: "Fail" }

const isObject = (value: unknown): value is RevisionSnapshot => !!value && typeof value === "object" && !Array.isArray(value)
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])
const idsOf = (value: unknown): string[] => listOf(value).filter((v): v is string => typeof v === "string")
const numbersOf = (value: unknown): number[] => listOf(value).filter((v): v is number => typeof v === "number")

const text = (value: unknown): string | null => {
    if (value === null || value === undefined) return null
    return String(value).trim() || null
}
const labelled = (labels: Record<string, string>) => (value: unknown): string | null => {
    const raw = text(value)
    return raw && (labels[raw] ?? raw)
}
const onOff = (value: unknown) => (value ? "On" : "Off")
const joined = (value: unknown, labels: Record<string, string> = {}) => listOf(value).map((v) => labels[String(v)] ?? String(v)).join(", ") || null
const days = (value: unknown) => `${Number(value ?? 0)} ${Number(value ?? 0) === 1 ? "day" : "days"}`

const day = (value: unknown): string | null => {
    const raw = value instanceof Date ? value : typeof value === "string" && value ? new Date(value) : null
    if (!raw || Number.isNaN(raw.getTime())) return null
    return raw.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
}

const clock = (value: unknown): string | null => {
    const match = /^(\d{1,2}):(\d{2})$/.exec(text(value) ?? "")
    if (!match) return null
    const hour = Number(match[1])
    return `${hour % 12 || 12}:${match[2]} ${hour < 12 ? "AM" : "PM"}`
}

const weekdays = (value: unknown): string => {
    const picked = numbersOf(value)
    if (!Array.isArray(value) || picked.length === 7) return "Every day"
    return WEEK_ORDER.filter((d) => picked.includes(d)).map((d) => DAY_NAMES[d]).join(", ") || "No days"
}

const pickedDays = (value: unknown, row: RevisionSnapshot): string | null =>
    [...numbersOf(value)].sort((a, b) => a - b).map((d) => (row.recurrence === "TWICE_WEEKLY" ? DAY_NAMES[d] ?? String(d) : String(d))).join(", ") || null

const exhibitions = (value: unknown): string | null =>
    (listOf(value) as ExhibitionRange[]).map((r) => {
        const place = [r.location, r.venue, r.venueClass].filter(Boolean).join(", ")
        return `${day(r.start) ?? r.start} to ${day(r.end) ?? r.end}${place ? ` (${place})` : ""}`
    }).join("; ") || null

const byKey = (value: unknown, format: (entry: unknown) => string): string | null =>
    isObject(value) ? Object.entries(value).map(([k, v]) => `${k}: ${format(v)}`).sort().join("; ") || null : null

const SETUP_FIELDS: Field[] = [
    { key: "name", label: "Name", format: text },
    { key: "description", label: "Description", format: text },
    { key: "icon", label: "Icon", format: (v) => text(v)?.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase()) ?? null },
    { key: "isActive", label: "Status", format: (v) => (v ? "Live" : "Off") },
    { key: "recurrence", label: "Repeats", format: labelled(RECURRENCE) },
    { key: "activeWeekdays", label: "Working days", format: (v, row) => (row.recurrence === "DAILY" ? weekdays(v) : null) },
    { key: "occurrenceDays", label: "Due on", format: pickedDays },
    { key: "startDate", label: "Starts", format: day },
    { key: "endDate", label: "Ends", format: day },
    { key: "exhibitionRanges", label: "Exhibitions", format: exhibitions },
    { key: "exhibitionReset", label: "Exhibition runs", format: labelled(EXHIBITION_RESET) },
    { key: "opensTime", label: "Opens", format: clock },
    { key: "cutoffTime", label: "Closes", format: clock },
    { key: "lateUntilTime", label: "Late until", format: clock },
    { key: "earlyDays", label: "Shows early", format: days },
    { key: "lateDays", label: "Can finish late", format: days },
    { key: "staysOpen", label: "Stays open until done", format: onOff },
    { key: "isCritical", label: "Critical checklist", format: onOff },
    { key: "isVeryCritical", label: "Very critical", format: onOff },
    { key: "headGraceDays", label: "Extra days for the head", format: days },
    { key: "includeOnLeave", label: "Include people on leave", format: onOff },
    { key: "scoringMode", label: "Scoring", format: labelled(SCORING) },
    { key: "responseMode", label: "Copies", format: labelled(COPIES) },
]

const ITEM_FIELDS: Field[] = [
    { key: "label", label: "Wording", format: text },
    { key: "itemType", label: "Answer type", format: (v, row) => (v === "STANDARD" ? (Number(row.requiredImageCount) > 0 ? "Photo" : "Checkbox") : labelled(ITEM_TYPE)(v)) },
    { key: "floor", label: "Floor", format: text },
    { key: "section", label: "Section", format: text },
    { key: "sectionOwnerId", label: "Section owner", format: (v, _row, nameOf) => (typeof v === "string" && v ? nameOf(v) : null) },
    { key: "isCritical", label: "Critical", format: onOff },
    { key: "allowNotApplicable", label: "Allow N/A", format: onOff },
    { key: "requiredImageCount", label: "Photos needed", format: (v) => String(Number(v ?? 0)) },
    { key: "maxImageCount", label: "Most photos", format: text },
    { key: "requiresLivePhoto", label: "Live camera only", format: onOff },
    { key: "options", label: "Options", format: (v) => joined(v) },
    { key: "acceptableAnswers", label: "Good answers", format: (v) => joined(v, FIXED_ANSWER) },
    { key: "acceptableMin", label: "Good from", format: text },
    { key: "acceptableMax", label: "Good up to", format: text },
    { key: "yesActions", label: "If yes or pass", format: (v) => joined(v, ACTION) },
    { key: "noActions", label: "If no or fail", format: (v) => joined(v, ACTION) },
    { key: "numberEntryUnit", label: "Unit", format: text },
    { key: "numberEntryMin", label: "Lowest allowed", format: text },
    { key: "numberEntryMax", label: "Highest allowed", format: text },
    { key: "ratingScale", label: "Rating out of", format: text },
    { key: "signatureLabels", label: "Signatures", format: (v) => joined(v) },
    { key: "qrExpectedValue", label: "Expected code", format: text },
    { key: "cashExpectedAmount", label: "Expected cash", format: text },
    { key: "gpsTargetLat", label: "Latitude", format: text },
    { key: "gpsTargetLng", label: "Longitude", format: text },
    { key: "gpsRadiusMeters", label: "Radius (m)", format: text },
    { key: "auditUserIds", label: "People checked", format: (v, _row, nameOf) => idsOf(v).map(nameOf).sort().join(", ") || null },
    { key: "auditOccupations", label: "Occupations checked", format: (v) => joined(v) },
    { key: "auditLeftOut", label: "People left out", format: (v, _row, nameOf) => idsOf(v).map(nameOf).sort().join(", ") || null },
    { key: "accessories", label: "Audit list", format: (v) => joined(v) },
    { key: "accessoriesFemale", label: "Audit list (women)", format: (v) => joined(v) },
    { key: "accessoriesMale", label: "Audit list (men)", format: (v) => joined(v) },
    { key: "accessoriesByType", label: "Audit list by dress", format: (v) => byKey(v, (entry) => joined(entry) ?? "none") },
    { key: "criticalAccessories", label: "Must-have items", format: (v) => joined(v) },
    { key: "accessoryPoints", label: "Points per item", format: (v) => byKey(v, String) },
    { key: "auditPhotoOnlyOnMiss", label: "Photo only on a miss", format: onOff },
]

const diffFields = (fields: Field[], before: RevisionSnapshot, after: RevisionSnapshot, nameOf: NameOf): RevisionPart[] =>
    fields.flatMap(({ key, label, format }) => {
        if (!(key in before) || !(key in after)) return []
        const [from, to] = [format(before[key], before, nameOf), format(after[key], after, nameOf)]
        return from === to ? [] : [{ label, from, to }]
    })

const diffIds = (group: RevisionGroup, label: string, key: string, before: RevisionSnapshot, after: RevisionSnapshot, nameOf: NameOf): RevisionChange[] => {
    if (!(key in before) || !(key in after)) return []
    const [was, now] = [new Set(idsOf(before[key])), new Set(idsOf(after[key]))]
    const names = (from: Set<string>, without: Set<string>) => [...from].filter((id) => !without.has(id)).map(nameOf).sort((a, b) => a.localeCompare(b))
    const [added, removed] = [names(now, was), names(was, now)]
    return [
        ...(added.length ? [{ group, kind: "added" as const, label, names: added }] : []),
        ...(removed.length ? [{ group, kind: "removed" as const, label, names: removed }] : []),
    ]
}

const itemsOf = (snapshot: RevisionSnapshot): RevisionSnapshot[] =>
    listOf(snapshot.items).filter(isObject).sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))

/** Sections that only changed their name, so a rename is one line and not one line for every question in it. */
const renamedSections = (pairs: [RevisionSnapshot, RevisionSnapshot][], was: RevisionSnapshot[], now: RevisionSnapshot[]): Map<string, string> => {
    const [oldNames, newNames] = [new Set(was.map((i) => text(i.section))), new Set(now.map((i) => text(i.section)))]
    const targets = new Map<string, Set<string | null>>()
    for (const [before, after] of pairs) {
        const from = text(before.section)
        if (from) targets.set(from, (targets.get(from) ?? new Set()).add(text(after.section)))
    }
    const renames = new Map<string, string>()
    const taken = new Set<string>()
    for (const [from, to] of targets) {
        const [only] = to
        if (to.size !== 1 || !only || newNames.has(from) || oldNames.has(only) || taken.has(only)) continue
        renames.set(from, only)
        taken.add(only)
    }
    return renames
}

const diffItems = (before: RevisionSnapshot, after: RevisionSnapshot, nameOf: NameOf): RevisionChange[] => {
    if (!Array.isArray(before.items) || !Array.isArray(after.items)) return []
    const [was, now] = [itemsOf(before), itemsOf(after)]
    const [wasById, nowIds] = [new Map(was.map((i) => [i.id, i])), new Set(now.map((i) => i.id))]
    const pairs = now.flatMap((item): [RevisionSnapshot, RevisionSnapshot][] => {
        const old = wasById.get(item.id)
        return old ? [[old, item]] : []
    })
    const group = "questions" as const
    const label = (item: RevisionSnapshot) => text(item.label) ?? "Untitled question"
    const renames = renamedSections(pairs, was, now)

    const edited = pairs.flatMap(([old, item]): RevisionChange[] => {
        const renamed = renames.has(text(old.section) ?? "")
        const parts = diffFields(ITEM_FIELDS, old, item, nameOf).filter((p) => !(renamed && p.label === "Section"))
        if ("referenceImageUrl" in old && "referenceImageUrl" in item && text(old.referenceImageUrl) !== text(item.referenceImageUrl)) {
            parts.push({ label: "Example photo", from: old.referenceImageUrl ? "Old photo" : null, to: item.referenceImageUrl ? "New photo" : null })
        }
        return parts.length ? [{ group, kind: "changed", label: label(old), parts }] : []
    })
    const keptOrder = was.filter((i) => nowIds.has(i.id)).map((i) => i.id)
    const moved = pairs.some(([, item], index) => item.id !== keptOrder[index])

    return [
        ...now.filter((i) => !wasById.has(i.id)).map((i): RevisionChange => ({ group, kind: "added", label: label(i) })),
        ...was.filter((i) => !nowIds.has(i.id)).map((i): RevisionChange => ({ group, kind: "removed", label: label(i) })),
        ...[...renames].map(([from, to]): RevisionChange => ({ group, kind: "changed", label: "Section name", from, to })),
        ...edited,
        ...(moved ? [{ group, kind: "changed" as const, label: "Question order" }] : []),
    ]
}

/** The Dress Types page logs the people it moved by name, under the list they were moved on. */
const dressTypeChanges = (after: RevisionSnapshot): RevisionChange[] => {
    const label = text(after.list)
    if (!label) return []
    return ([["added", after.peopleAdded], ["removed", after.peopleTakenOff]] as const).flatMap(([kind, value]) => {
        const names = text(value)?.split(", ")
        return names ? [{ group: "people" as const, kind, label, names }] : []
    })
}

/** What one save changed, in words an admin reads. A field that either side never recorded is left out. */
export const diffRevision = (before: RevisionSnapshot, after: RevisionSnapshot, nameOf: NameOf): RevisionChange[] => {
    // A roster sets the start and last day itself, so those two would only repeat it.
    const hasRoster = listOf(after.exhibitionRanges).length > 0
    const setup = SETUP_FIELDS.filter((f) => !(hasRoster && (f.key === "startDate" || f.key === "endDate")))
    return [
        ...diffFields(setup, before, after, nameOf).map((part): RevisionChange => ({ group: "setup", kind: "changed", ...part })),
        ...diffIds("setup", "Stores", "storeIds", before, after, nameOf),
        ...diffItems(before, after, nameOf),
        ...diffIds("people", "Fills it in", "assigneeIds", before, after, nameOf),
        ...diffIds("people", "Reviews it", "reviewerIds", before, after, nameOf),
        ...dressTypeChanges(after),
    ]
}

/** Every store and person id a snapshot mentions, so their names are looked up in one go. */
export const revisionIds = (snapshot: RevisionSnapshot): { stores: string[]; people: string[] } => ({
    stores: idsOf(snapshot.storeIds),
    people: [
        ...idsOf(snapshot.assigneeIds),
        ...idsOf(snapshot.reviewerIds),
        ...itemsOf(snapshot).flatMap((item) => [...idsOf(item.auditUserIds), ...idsOf(item.auditLeftOut), ...idsOf([item.sectionOwnerId])]),
    ],
})

export type RevisionLogRow = { id: string; action: string; actorId: string; actorName: string | null; before: unknown; after: unknown; createdAt: Date }

const ACTIONS = { CREATE: "created", UPDATE: "revised", ACTIVATE: "resumed", DEACTIVATE: "paused", DELETE: "deleted", RESTORE: "restored" } as const
export type RevisionAction = (typeof ACTIONS)[keyof typeof ACTIONS]
export const REVISION_LOG_ACTIONS = Object.keys(ACTIONS)

export type RevisionStep = { row: RevisionLogRow; action: RevisionAction; version: number | null; before: RevisionSnapshot | null; after: RevisionSnapshot }

const versionOf = (row: RevisionLogRow) => (isObject(row.after) ? Number(row.after.version ?? 0) : 0)
/** Log times are whole seconds, so saves made in the same second fall back to their version. */
const oldestFirst = (a: RevisionLogRow, b: RevisionLogRow) =>
    a.createdAt.getTime() - b.createdAt.getTime() || Number(b.action === "CREATE") - Number(a.action === "CREATE") || versionOf(a) - versionOf(b)

/**
 * Pairs each log row with the checklist as it stood before it. Rows written before updates kept their own "before"
 * are paired with the row that came ahead of them, which is why older revisions can be read too.
 */
export const revisionSteps = (rows: RevisionLogRow[]): RevisionStep[] => {
    let state: RevisionSnapshot | null = null
    return [...rows].sort(oldestFirst).flatMap((row): RevisionStep[] => {
        const action = ACTIONS[row.action as keyof typeof ACTIONS]
        if (!action) return []
        const before: RevisionSnapshot | null = isObject(row.before) ? row.before : state
        const after: RevisionSnapshot = isObject(row.after) ? row.after : {}
        const known = typeof after.version === "number" ? after.version : null
        // A roster applied across checklists used to log only the roster, though it is a version of its own.
        const version: number | null = known ?? (action === "revised" && typeof state?.version === "number" ? state.version + 1 : null)
        state = { ...state, ...before, ...after, ...(version === null ? {} : { version }) }
        return [{ row, action, version, before, after }]
    })
}
