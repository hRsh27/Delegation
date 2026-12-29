import { and, asc, eq, inArray, isNotNull, notInArray, or, sql } from "drizzle-orm";
import { createId } from "@paralleldrive/cuid2";
import { db } from "../../config/db.js";
import { checklistDefinitionItems } from "../../db/schema/checklistDefinition.js";
import { departments, occupations, users } from "../../db/schema/core.js";
import { AppError } from "../../utils/AppError.js";
import { auditService } from "../audit/audit.service.js";
import type { OccupationInput } from "./department.validation.js";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export type OccupationRow = { id: string; name: string };

/** Puts each department's own occupations on it, A-Z. */
export const withOccupations = async <T extends { id: string }>(rows: T[]): Promise<(T & { occupations: OccupationRow[] })[]> => {
    if (!rows.length) return [];
    const found = await db.select({ id: occupations.id, name: occupations.name, departmentId: occupations.departmentId }).from(occupations)
        .where(inArray(occupations.departmentId, rows.map((r) => r.id))).orderBy(asc(occupations.name));
    const byDepartment = new Map<string, OccupationRow[]>();
    for (const { departmentId, ...row } of found) byDepartment.set(departmentId, [...(byDepartment.get(departmentId) ?? []), row]);
    return rows.map((row) => ({ ...row, occupations: byDepartment.get(row.id) ?? [] }));
};

/** Audits follow an occupation by name, so they learn its new one. The old name goes once no department has it. */
const renameInAudits = async (tx: Tx, renamed: readonly { from: string; to: string }[]) => {
    if (!renamed.length) return;
    const items = await tx.select({ id: checklistDefinitionItems.id, names: checklistDefinitionItems.auditOccupations }).from(checklistDefinitionItems)
        .where(isNotNull(checklistDefinitionItems.auditOccupations));
    if (!items.length) return;
    const inUse = new Set((await tx.selectDistinct({ name: occupations.name }).from(occupations)).map((o) => o.name.toLowerCase()));
    const newName = new Map(renamed.map(({ from, to }) => [from.toLowerCase(), to]));
    for (const { id, names } of items) {
        if (!names?.some((name) => newName.has(name.toLowerCase()))) continue;
        const next = new Map(names.flatMap((name) => {
            const to = newName.get(name.toLowerCase());
            return !to ? [name] : inUse.has(name.toLowerCase()) ? [name, to] : [to];
        }).map((name) => [name.toLowerCase(), name]));
        await tx.update(checklistDefinitionItems).set({ auditOccupations: [...next.values()] }).where(eq(checklistDefinitionItems.id, id));
    }
};

/** Makes a department's occupations match the list: renamed ones keep their people, removed ones leave theirs without one. */
export const saveOccupations = async (tx: Tx, departmentId: string, wanted: readonly OccupationInput[]) => {
    const current = await tx.select({ id: occupations.id, name: occupations.name }).from(occupations).where(eq(occupations.departmentId, departmentId)).for("update");
    const names = new Map(current.map((o) => [o.id, o.name]));
    const kept = wanted.flatMap((o) => (o.id && names.has(o.id) ? [o.id] : []));
    await tx.delete(occupations).where(and(eq(occupations.departmentId, departmentId), kept.length ? notInArray(occupations.id, kept) : undefined));
    const updatedAt = new Date();
    const rename = (id: string, name: string) => tx.update(occupations).set({ name, updatedAt }).where(eq(occupations.id, id));
    const renamed = wanted.flatMap(({ id, name }) => (id && names.has(id) && names.get(id) !== name ? [{ id, name }] : []));
    // Old names are let go first, so two occupations can swap theirs.
    for (const { id } of renamed) await rename(id, id);
    for (const { id, name } of renamed) await rename(id, name);
    await renameInAudits(tx, renamed.map(({ id, name }) => ({ from: names.get(id)!, to: name })));
    const added = wanted.filter(({ id }) => !id || !names.has(id));
    if (added.length) await tx.insert(occupations).values(added.map(({ name }) => ({ id: createId(), departmentId, name })));
};

/** What a person in this department can be: its own occupations, and those of the department around it. */
const choicesIn = async (departmentId: string | null): Promise<OccupationRow[]> => {
    if (!departmentId) return [];
    return db.select({ id: occupations.id, name: occupations.name }).from(occupations).where(or(
        eq(occupations.departmentId, departmentId),
        sql`${occupations.departmentId} = (SELECT d.parentId FROM ${departments} d WHERE d.id = ${departmentId})`,
    ));
};

export const assertOccupation = async (occupationId: string | null | undefined, departmentId: string | null) => {
    if (!occupationId) return;
    if (!(await choicesIn(departmentId)).some((o) => o.id === occupationId)) throw AppError.badRequest("That occupation isn't in this person's department. Pick another one.");
};

/** What each occupation becomes when its people move: the same one if it still fits, else the one with the same name there, else none. */
export const carryOccupations = async (occupationIds: readonly (string | null)[], toDepartmentId: string | null): Promise<(occupationId: string | null) => string | null> => {
    const ids = [...new Set(occupationIds.filter((id): id is string => !!id))];
    if (!ids.length) return () => null;
    const [held, choices] = await Promise.all([
        db.select({ id: occupations.id, name: occupations.name }).from(occupations).where(inArray(occupations.id, ids)),
        choicesIn(toDepartmentId),
    ]);
    const next = new Map(held.map((o) => [
        o.id,
        (choices.find((c) => c.id === o.id) ?? choices.find((c) => c.name.toLowerCase() === o.name.toLowerCase()))?.id ?? null,
    ]));
    return (id) => (id && next.get(id)) || null;
};

/** Finds the occupation with this name for each department, or adds it. A sub-department uses the list of the department around it. */
export const occupationNamed = async (tx: Tx, name: string, departmentIds: readonly string[], actorId: string): Promise<Map<string, string>> => {
    const ids = [...new Set(departmentIds)];
    if (!ids.length) return new Map();
    const placed = await tx.select({ id: departments.id, parentId: departments.parentId }).from(departments).where(inArray(departments.id, ids));
    const mains = [...new Set(placed.map((d) => d.parentId ?? d.id))].sort();
    // Held until the end, so two people adding the same name can't both add it.
    await tx.select({ id: departments.id }).from(departments).where(inArray(departments.id, mains)).orderBy(asc(departments.id)).for("update");
    const found = await tx.select({ id: occupations.id, departmentId: occupations.departmentId }).from(occupations)
        .where(and(inArray(occupations.departmentId, [...new Set([...ids, ...mains])]), eq(occupations.name, name))).for("update");
    const byDepartment = new Map(found.map((o) => [o.departmentId, o.id]));
    const missing = [...new Set(placed.filter((d) => !byDepartment.has(d.id)).map((d) => d.parentId ?? d.id))].filter((id) => !byDepartment.has(id));
    for (const departmentId of missing) {
        const id = createId();
        await tx.insert(occupations).values({ id, departmentId, name });
        await auditService.recordInTx(tx, { entityType: "Department", entityId: departmentId, action: "UPDATE", actorId, after: { occupationAdded: name } });
        byDepartment.set(departmentId, id);
    }
    return new Map(placed.map((d) => [d.id, (byDepartment.get(d.id) ?? byDepartment.get(d.parentId ?? d.id))!]));
};

/** People keep only occupations their department still offers, once it leaves the department around it. */
export const dropParentOccupations = (tx: Tx, departmentId: string, oldParentId: string) =>
    tx.update(users).set({ occupationId: null }).where(and(
        eq(users.departmentId, departmentId),
        inArray(users.occupationId, tx.select({ id: occupations.id }).from(occupations).where(eq(occupations.departmentId, oldParentId))),
    ));
