import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "../../config/db.js";
import { invalidate } from "../../config/queryCache.js";
import { users } from "../../db/schema/core.js";
import { invalidateAuthUsers } from "../../middleware/auth/authCache.js";
import { emitOrgChanged } from "../../sockets/socket.js";
import { AppError } from "../../utils/AppError.js";
import { objectId } from "../../utils/index.js";
import { auditService } from "../audit/audit.service.js";
import { occupationName } from "../departments/department.validation.js";
import { occupationNamed } from "../departments/occupations.js";
import { refreshAuditsByOccupation } from "./userChecklistSync.js";

export const setOccupationsSchema = z.object({
    people: z.array(z.object({ id: objectId, occupation: occupationName })).min(1, "Choose at least one person").max(1000),
}).refine(({ people }) => new Set(people.map((p) => p.id)).size === people.length, { message: "Each person can have only one occupation" });
export type SetOccupationsInput = z.infer<typeof setOccupationsSchema>;

/** Gives many people their own occupations in one go: everyone is saved, or nobody is. */
export const setOccupations = async ({ people }: SetOccupationsInput, actor: { id: string; role: string }) => {
    const changed = await db.transaction(async (tx) => {
        const rows = await tx.select({ id: users.id, role: users.role, departmentId: users.departmentId, occupationId: users.occupationId }).from(users)
            .where(inArray(users.id, people.map((p) => p.id))).orderBy(asc(users.id)).for("update");
        if (rows.length !== people.length) throw AppError.notFound("Some of these people no longer exist. Refresh the list and try again.");
        if (actor.role === "PC" && rows.some((r) => r.role === "ADMIN" || r.role === "OWNER")) throw AppError.forbidden("Only an admin can create or change admin and owner accounts.");

        const byId = new Map(rows.map((r) => [r.id, r]));
        const groups = new Map<string, { name: string; people: { id: string; departmentId: string; occupationId: string | null }[] }>();
        for (const { id, occupation } of people) {
            const { departmentId, occupationId } = byId.get(id)!;
            if (!departmentId) throw AppError.badRequest("An occupation belongs to a department. Give everyone you picked a department first.");
            const key = occupation.toLowerCase();
            const group = groups.get(key) ?? { name: occupation, people: [] };
            group.people.push({ id, departmentId, occupationId });
            groups.set(key, group);
        }

        const updatedAt = new Date();
        const done: string[] = [];
        for (const group of groups.values()) {
            const occupationIn = await occupationNamed(tx, group.name, group.people.map((p) => p.departmentId), actor.id);
            for (const { id, departmentId, occupationId } of group.people) {
                const next = occupationIn.get(departmentId)!;
                if (next === occupationId) continue;
                await tx.update(users).set({ occupationId: next, updatedAt }).where(eq(users.id, id));
                await auditService.recordInTx(tx, { entityType: "User", entityId: id, action: "UPDATE", actorId: actor.id, before: { occupationId }, after: { occupationId: next } });
                done.push(id);
            }
        }
        return done;
    });

    if (changed.length) {
        await invalidateAuthUsers(...changed);
        await refreshAuditsByOccupation("setting occupations");
        await invalidate("lookup:Department");
        emitOrgChanged("department");
        emitOrgChanged("user");
    }
    return { updated: changed.length };
};
