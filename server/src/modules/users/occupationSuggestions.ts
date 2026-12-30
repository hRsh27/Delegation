import { and, asc, eq, isNull, ne, notInArray } from "drizzle-orm";
import { db } from "../../config/db.js";
import { checklistDefinitionAssignees, checklistDefinitions } from "../../db/schema/checklistDefinition.js";
import { occupations, users } from "../../db/schema/core.js";
import { groupBy } from "../../utils/groupBy.js";
import { occupationFromChecklists } from "./occupationFromChecklists.js";

export type OccupationSuggestion = { userId: string; occupation: string | null; checklists: string[] };

/** Active people without an occupation, the checklists they fill, and what those say they do. Audits are left out: they are about other people's work. */
export const listOccupationSuggestions = async (viewerRole: string): Promise<OccupationSuggestion[]> => {
    const [people, filled, named] = await Promise.all([
        db.select({ id: users.id }).from(users).where(and(
            eq(users.isActive, true),
            isNull(users.occupationId),
            notInArray(users.role, viewerRole === "PC" ? ["OWNER", "ADMIN"] : ["OWNER"]),
        )),
        db.select({ userId: checklistDefinitionAssignees.userId, name: checklistDefinitions.name }).from(checklistDefinitionAssignees)
            .innerJoin(checklistDefinitions, eq(checklistDefinitions.id, checklistDefinitionAssignees.definitionId))
            .innerJoin(users, eq(users.id, checklistDefinitionAssignees.userId))
            .where(and(
                eq(checklistDefinitions.isActive, true),
                isNull(checklistDefinitions.deletedAt),
                ne(checklistDefinitions.scoringMode, "POINTS"),
                isNull(users.occupationId),
            )).orderBy(asc(checklistDefinitions.name)),
        db.selectDistinct({ name: occupations.name }).from(occupations).orderBy(asc(occupations.name)),
    ]);
    const inUse = named.map((o) => o.name);
    const byPerson = groupBy(filled, (f) => f.userId);
    return people.map(({ id }) => {
        const checklists = (byPerson.get(id) ?? []).map((f) => f.name);
        return { userId: id, occupation: occupationFromChecklists(checklists, inUse), checklists };
    });
};
