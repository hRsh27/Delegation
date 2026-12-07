import { and, eq, inArray, or } from "drizzle-orm"
import { db } from "../../config/db.js"
import { invalidate, cacheKey } from "../../config/queryCache.js"
import { departments, stores, users } from "../../db/schema/index.js"
import { emitOrgChanged } from "../../sockets/socket.js"
import { auditService } from "../audit/audit.service.js"
import { refreshLiveChecklistsForUsers } from "../users/userChecklistSync.js"
import type { UpdateNaPolicyInput } from "./checklistNaPolicy.validation.js"

const patchOf = (input: UpdateNaPolicyInput) => ({
    ...(input.naAllowed !== undefined ? { checklistNaAllowed: input.naAllowed } : {}),
    ...(input.naCommentRequired !== undefined ? { checklistNaCommentRequired: input.naCommentRequired } : {}),
})

export const checklistNaPolicyService = {
    /**
     * Sets the checklist N/A switches on many departments and stores at once, then refreshes today's open
     * runs of the people there so the new rule applies straight away (finished questions keep theirs).
     */
    async update(input: UpdateNaPolicyInput, actorId: string) {
        const patch = { ...patchOf(input), updatedAt: new Date() }
        const departmentIds = [...new Set(input.departmentIds)]
        const storeIds = [...new Set(input.storeIds)]

        await db.transaction(async (tx) => {
            if (departmentIds.length) await tx.update(departments).set(patch).where(inArray(departments.id, departmentIds))
            if (storeIds.length) await tx.update(stores).set(patch).where(inArray(stores.id, storeIds))
            await auditService.recordInTx(tx, {
                entityType: "ChecklistNaPolicy",
                entityId: "bulk",
                action: "UPDATE",
                actorId,
                after: { departmentIds, storeIds, ...patchOf(input) },
            })
        })

        await Promise.all([invalidate("lookup:Department"), invalidate(cacheKey("lookup", "Store"))])
        if (departmentIds.length) emitOrgChanged("department")
        if (storeIds.length) emitOrgChanged("store")

        const scope = [
            departmentIds.length ? inArray(users.departmentId, departmentIds) : undefined,
            storeIds.length ? inArray(users.storeId, storeIds) : undefined,
        ].filter((c) => c !== undefined)
        const people = await db.select({ id: users.id }).from(users).where(and(eq(users.isActive, true), or(...scope)))
        // Updating open runs can take a while for a big org, so it runs after the reply.
        void refreshLiveChecklistsForUsers(people.map((p) => p.id), "changing the N/A rules")

        return { departments: departmentIds.length, stores: storeIds.length, people: people.length }
    },
}
