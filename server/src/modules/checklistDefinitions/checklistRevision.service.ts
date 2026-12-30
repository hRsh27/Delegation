import { and, desc, eq, inArray } from "drizzle-orm"
import { db } from "../../config/db.js"
import { auditLogs, checklistDefinitions, stores, users } from "../../db/schema/index.js"
import { AppError } from "../../utils/AppError.js"
import { NOT_DELETED } from "./checklistDefinitionSupport.js"
import { diffRevision, revisionIds, revisionSteps, REVISION_LOG_ACTIONS, type RevisionAction, type RevisionChange } from "./checklistRevisionDiff.js"

export type ChecklistRevision = {
    id: string
    action: RevisionAction
    version: number | null
    at: string
    actor: { name: string; avatarUrl: string | null }
    /** Null when the log no longer holds what the checklist looked like before this save. */
    changes: RevisionChange[] | null
}

export type ChecklistRevisionPage = { revisionCount: number; entries: ChecklistRevision[]; nextPage: number | null }

const PAGE_SIZE = 15

const loadRows = async (definitionId: string, page: number) => {
    // Sorted on ids alone: snapshots are large, and sorting them can run MySQL out of sort memory.
    const ids = await db.select({ id: auditLogs.id }).from(auditLogs)
        .where(and(eq(auditLogs.entityType, "ChecklistDefinition"), eq(auditLogs.entityId, definitionId), inArray(auditLogs.action, REVISION_LOG_ACTIONS)))
        .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
        .limit(PAGE_SIZE + 1)
        .offset((page - 1) * PAGE_SIZE)
    if (!ids.length) return []
    const rows = await db.select({
        id: auditLogs.id,
        action: auditLogs.action,
        actorId: auditLogs.actorId,
        actorName: auditLogs.actorName,
        before: auditLogs.before,
        after: auditLogs.after,
        createdAt: auditLogs.createdAt,
    }).from(auditLogs).where(inArray(auditLogs.id, ids.map((r) => r.id)))
    const byId = new Map(rows.map((r) => [r.id, r]))
    return ids.flatMap(({ id }) => byId.get(id) ?? [])
}

export const checklistRevisionService = {
    async list(definitionId: string, page: number): Promise<ChecklistRevisionPage> {
        const [definition] = await db.select({ version: checklistDefinitions.version }).from(checklistDefinitions)
            .where(and(eq(checklistDefinitions.id, definitionId), NOT_DELETED)).limit(1)
        if (!definition) throw AppError.notFound("Checklist not found")

        const rows = await loadRows(definitionId, page)
        const hasMore = rows.length > PAGE_SIZE
        const steps = revisionSteps(rows)
        // The extra row is only there to compare the oldest shown entry with.
        const shown = (hasMore ? steps.slice(1) : steps).reverse()

        const mentioned = shown.filter((s) => s.action === "revised").flatMap((s) => [s.before ?? {}, s.after]).map(revisionIds)
        const storeIds = [...new Set(mentioned.flatMap((m) => m.stores))]
        const userIds = [...new Set([...mentioned.flatMap((m) => m.people), ...shown.map((s) => s.row.actorId)])]
        const [storeRows, userRows] = await Promise.all([
            storeIds.length ? db.select({ id: stores.id, name: stores.name }).from(stores).where(inArray(stores.id, storeIds)) : [],
            userIds.length
                ? db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, avatarUrl: users.avatarUrl }).from(users).where(inArray(users.id, userIds))
                : [],
        ])
        const people = new Map(userRows.map((u) => [u.id, { name: `${u.firstName} ${u.lastName ?? ""}`.trim(), avatarUrl: u.avatarUrl }]))
        const names = new Map([...storeRows.map((s) => [s.id, s.name] as const), ...[...people].map(([id, p]) => [id, p.name] as const)])
        const nameOf = (id: string) => names.get(id) ?? "No longer in the app"

        return {
            // The version goes up by one on every save, so the count holds even after old log rows are cleared.
            revisionCount: Math.max(0, definition.version - 1),
            entries: shown.map(({ row, action, version, before, after }) => ({
                id: row.id,
                action,
                version,
                at: row.createdAt.toISOString(),
                actor: people.get(row.actorId) ?? { name: row.actorName ?? "System", avatarUrl: null },
                changes: action !== "revised" ? [] : before && diffRevision(before, after, nameOf),
            })),
            nextPage: hasMore ? page + 1 : null,
        }
    },
}
