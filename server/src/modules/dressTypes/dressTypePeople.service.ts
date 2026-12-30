import { and, eq, inArray, isNull, sql } from "drizzle-orm"
import { db } from "../../config/db.js"
import { dressTypes, users } from "../../db/schema/core.js"
import { checklistDefinitionItemAuditUsers, checklistDefinitionItems, checklistDefinitions } from "../../db/schema/checklistDefinition.js"
import { AppError } from "../../utils/AppError.js"
import { emitOrgChanged } from "../../sockets/socket.js"
import { invalidateAuthUsers } from "../../middleware/auth/authCache.js"
import { auditService, type DbTransaction } from "../audit/audit.service.js"
import { emitToStores } from "../checklistDefinitions/checklistDefinitionSupport.js"
import { ADMIN_ACCOUNTS_MESSAGE, isProtectedRole } from "../users/adminAccountGuard.js"
import { refreshLiveChecklistsForDefinitions } from "../users/userChecklistSync.js"
import { listKeyOf, nameKey } from "./dressTypeOverview.js"
import { planListChange, questionsOf, type ListChange } from "./listPeople.js"
import { loadTeamChecks, type TeamCheck } from "./teamChecks.js"
import type { ChangeDressTypePeopleInput } from "./dressType.validation.js"

type Actor = { id: string; role: string }

const GONE = "This dress type is no longer there. Refresh the page and try again."

const loadPeople = async (ids: string[]) => {
    const rows = await db.select({ id: users.id, firstName: users.firstName, lastName: users.lastName, role: users.role, storeId: users.storeId, isActive: users.isActive, dressTypeId: users.dressTypeId })
        .from(users).where(inArray(users.id, ids))
    return rows.map(({ firstName, lastName, ...row }) => ({ ...row, name: `${firstName} ${lastName ?? ""}`.trim() }))
}

const saveChange = async (tx: DbTransaction, { check, pick, unpick, leftOut }: ListChange) => {
    const links = checklistDefinitionItemAuditUsers
    if (unpick.length) await tx.delete(links).where(and(eq(links.itemId, check.id), inArray(links.userId, unpick)))
    if (pick.length) await tx.insert(links).values(pick.map((userId) => ({ itemId: check.id, userId })))
    await tx.update(checklistDefinitionItems).set({ auditLeftOut: leftOut.length ? leftOut : null, updatedAt: new Date() }).where(eq(checklistDefinitionItems.id, check.id))
}

/** The dress type itself, for one added by hand: who has it on their own page. */
const saveHolders = async (tx: DbTransaction, typeId: string, join: string[], leave: string[], actorId: string) => {
    const rows = await tx.select({ id: users.id, dressTypeId: users.dressTypeId }).from(users).where(inArray(users.id, [...join, ...leave])).for("update")
    const joining = rows.filter((r) => join.includes(r.id) && r.dressTypeId !== typeId)
    const leaving = rows.filter((r) => leave.includes(r.id) && r.dressTypeId === typeId)
    for (const [group, next] of [[joining, typeId], [leaving, null]] as const) {
        if (group.length) await tx.update(users).set({ dressTypeId: next, updatedAt: new Date() }).where(inArray(users.id, group.map((r) => r.id)))
        for (const row of group) {
            await auditService.recordInTx(tx, { entityType: "User", entityId: row.id, action: "UPDATE", actorId, before: { dressTypeId: row.dressTypeId }, after: { dressTypeId: next } })
        }
    }
    return [...joining, ...leaving].map((r) => r.id)
}

/** Adds people to a dress type and takes others off it, on the audits that check it and on the people themselves. */
export const changeDressTypePeople = async ({ id, join, leave, onlyHere }: ChangeDressTypePeopleInput, actor: Actor) => {
    const listKey = listKeyOf(id)
    const [type] = listKey === null ? await db.select({ id: dressTypes.id, name: dressTypes.name }).from(dressTypes).where(eq(dressTypes.id, id)).limit(1) : []
    const key = listKey ?? (type && nameKey(type.name))
    if (key === undefined) throw AppError.notFound(GONE)

    const people = await loadPeople([...join, ...leave])
    const joining = people.filter((p) => join.includes(p.id))
    if (joining.length !== join.length || joining.some((p) => !p.isActive || p.role === "OWNER")) {
        throw AppError.badRequest("Someone you picked has left. Refresh the page and try again.")
    }
    if (type && actor.role === "PC" && people.some((p) => isProtectedRole(p.role))) throw AppError.forbidden(ADMIN_ACCOUNTS_MESSAGE)

    const questions = questionsOf(await loadTeamChecks(), key)
    if (!type && !questions.length) throw AppError.notFound(GONE)
    if (!type) {
        const outside = joining.filter((p) => !p.storeId || !questions.some((q) => q.storeIds.includes(p.storeId!)))
        if (outside.length) throw AppError.badRequest(`No audit with this list covers the store of ${outside.map((p) => p.name).join(", ")}.`)
    }

    const definitionIds = [...new Set(questions.map((q) => q.audit.id))].sort()
    const { changes, holders } = await db.transaction(async (tx) => {
        const versions = new Map<string, number>()
        if (definitionIds.length) {
            const locked = await tx.select({ id: checklistDefinitions.id, version: checklistDefinitions.version }).from(checklistDefinitions)
                .where(and(inArray(checklistDefinitions.id, definitionIds), isNull(checklistDefinitions.deletedAt))).orderBy(checklistDefinitions.id).for("update")
            for (const row of locked) versions.set(row.id, row.version)
        }
        const checks = (await loadTeamChecks(tx)).filter((c) => definitionIds.includes(c.audit.id))
        const changes = planListChange(checks, key, { join: joining, leave, onlyHere })
        for (const change of changes) await saveChange(tx, change)
        const changedIds = [...new Set(changes.map((c) => c.check.audit.id))]
        if (changedIds.length) {
            // A builder open on this audit must reload, or its save would put the old people back.
            await tx.update(checklistDefinitions).set({ version: sql`${checklistDefinitions.version} + 1`, updatedAt: new Date() }).where(inArray(checklistDefinitions.id, changedIds))
        }
        const names = new Map(people.map((p) => [p.id, p.name]))
        const namesOf = (ids: readonly string[]) => ids.map((personId) => names.get(personId)).filter(Boolean).join(", ")
        for (const { check, pick, unpick, leftOut } of changes) {
            const added = [...pick, ...check.leftOut.filter((personId) => !leftOut.includes(personId))]
            const removed = [...unpick, ...leftOut.filter((personId) => !check.leftOut.includes(personId))]
            await auditService.recordInTx(tx, {
                entityType: "ChecklistDefinition", entityId: check.audit.id, action: "UPDATE", actorId: actor.id,
                before: { name: check.audit.name }, after: { name: check.audit.name, version: (versions.get(check.audit.id) ?? 0) + 1, list: check.label, peopleAdded: namesOf(added), peopleTakenOff: namesOf(removed) },
            })
        }
        return { changes, holders: type && people.length ? await saveHolders(tx, type.id, join, leave, actor.id) : [] }
    })

    if (holders.length) {
        await invalidateAuthUsers(...holders)
        emitOrgChanged("user")
    }
    const changed = new Map(changes.map(({ check }): [string, TeamCheck] => [check.audit.id, check]))
    await refreshLiveChecklistsForDefinitions([...changed.values()].filter((c) => c.audit.isActive).map((c) => c.audit.id), "changing a dress type's people")
    for (const [definitionId, check] of changed) emitToStores("checklist-definition:updated", [...check.storeIds], { definitionId })
    return { audits: changed.size }
}
