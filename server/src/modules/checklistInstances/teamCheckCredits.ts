import { and, eq, sql, type SQL } from "drizzle-orm"
import { db } from "../../config/db.js"
import {
    checklistDefinitions,
    checklistInstanceItems,
    checklistInstanceItemSubmissionAccessories,
    checklistInstanceItemSubmissionImages,
    checklistInstanceItemSubmissions,
    checklistInstances,
    users,
} from "../../db/schema/index.js"
import { inTeamOf } from "../departments/departmentTeams.js"
import { personFractionSql, personPassSql } from "./auditScore.js"

/**
 * From this day a team check, such as a uniform audit, counts for each person checked and not for the run it was on.
 * Runs of earlier days keep the old rule, one averaged answer on the run and none for the person, so reported scores do not move.
 */
export const TEAM_CHECKS_COUNT_FROM = "2027-01-01"

/** Whether a team check is still one of its run's own answers in people's results, off the run's alias. */
export const runKeepsTeamChecksOn = (run: string): SQL => sql`(${sql.raw(`${run}.periodStart`)} < ${TEAM_CHECKS_COUNT_FROM})`

type Approval = { verificationStatus: string; verifiedAt: Date | null; verifiedBy: string | null }

/** A reason with proof is accepted when someone else approves the run. Keep in step with EXCUSED. */
export const isExcused = (run: Approval, person: { userId: string; hasProof: boolean }): boolean =>
    person.hasProof && run.verificationStatus === "APPROVED" && run.verifiedAt !== null && run.verifiedBy !== person.userId

const EXCUSED = sql`(ci.verificationStatus = 'APPROVED' AND ci.verifiedAt IS NOT NULL AND NOT (ci.verifiedBy <=> su.userId) AND EXISTS (
    SELECT 1 FROM ${checklistInstanceItemSubmissionImages} pf WHERE pf.submissionId = su.id AND pf.purpose = 'PROOF'
))`

const WEIGHT = sql`(CASE WHEN cii.isCritical = 1 THEN 2 ELSE 1 END)`

/** One row per person checked, over the aliases `su`, `cii` and `ci`. Nothing counts before the run is sent in. */
export const TEAM_CHECK_SOURCE = sql`${checklistInstanceItemSubmissions} su
    JOIN ${checklistInstanceItems} cii ON cii.id = su.itemId
    JOIN ${checklistInstances} ci ON ci.id = cii.instanceId
    JOIN ${checklistDefinitions} d ON d.id = ci.definitionId
    JOIN ${users} ON ${users.id} = su.userId`

export const TEAM_CHECK_COUNTS = sql`(
    ci.periodStart >= ${TEAM_CHECKS_COUNT_FROM}
    AND ci.deletedAt IS NULL AND ci.verificationStatus <> 'NOT_SUBMITTED'
    AND cii.itemType = 'AUDIT' AND cii.isNotApplicable = 0 AND cii.waivedAt IS NULL
    AND su.isDone = 1 AND su.isNotApplicable = 0
    AND EXISTS (SELECT 1 FROM ${checklistInstanceItemSubmissionAccessories} la WHERE la.submissionId = su.id)
)`

export const TEAM_CHECK_SUMS = {
    checks: sql`COUNT(*)`,
    passed: sql`SUM(CASE WHEN ${EXCUSED} OR ${personPassSql(sql`su.id`)} THEN 1 ELSE 0 END)`,
    weightedScored: sql`SUM(${WEIGHT})`,
    weightedGood: sql`SUM(${WEIGHT} * (CASE WHEN ${EXCUSED} THEN 1 ELSE ${personFractionSql(sql`su.id`)} END))`,
}

export type TeamCheckCredit = {
    instanceId: string
    definitionId: string
    title: string
    recurrence: string
    storeId: string
    /** The day the run is for, as YYYY-MM-DD. */
    day: string
    userId: string
    firstName: string
    lastName: string | null
    role: string
    departmentId: string | null
    homeStoreId: string | null
    isActive: boolean
    checks: number
    passed: number
    weightedScored: number
    weightedGood: number
}

export type TeamCheckFilter = { from: string; to: string; storeId?: string; recurrence?: string; userId?: string; departmentId?: string; people?: SQL }

/** What each person's own team checks put into their compliance, one row per person and run. */
export const loadTeamCheckCredits = async ({ from, to, storeId, recurrence, userId, departmentId, people }: TeamCheckFilter): Promise<TeamCheckCredit[]> => {
    if (to < TEAM_CHECKS_COUNT_FROM) return []
    const where = and(
        TEAM_CHECK_COUNTS,
        sql`d.deletedAt IS NULL`,
        sql`ci.periodStart >= ${from} AND ci.periodStart <= ${to}`,
        storeId ? sql`ci.storeId = ${storeId}` : undefined,
        recurrence ? sql`ci.recurrence = ${recurrence}` : undefined,
        userId ? eq(users.id, userId) : undefined,
        departmentId ? inTeamOf(users.departmentId, departmentId) : undefined,
        people,
    )
    const [rows] = await db.execute(sql`
        SELECT ci.id AS instanceId, ci.definitionId AS definitionId, ci.title AS title, ci.recurrence AS recurrence, ci.storeId AS storeId,
            DATE_FORMAT(ci.periodStart, '%Y-%m-%d') AS day,
            ${users.id} AS userId, ${users.firstName} AS firstName, ${users.lastName} AS lastName, ${users.role} AS role,
            ${users.departmentId} AS departmentId, ${users.storeId} AS homeStoreId, ${users.isActive} AS isActive,
            ${TEAM_CHECK_SUMS.checks} AS checks, ${TEAM_CHECK_SUMS.passed} AS passed,
            ${TEAM_CHECK_SUMS.weightedScored} AS weightedScored, ${TEAM_CHECK_SUMS.weightedGood} AS weightedGood
        FROM ${TEAM_CHECK_SOURCE}
        WHERE ${where}
        GROUP BY ci.id, ci.definitionId, ci.title, ci.recurrence, ci.storeId, ci.periodStart,
            ${users.id}, ${users.firstName}, ${users.lastName}, ${users.role}, ${users.departmentId}, ${users.storeId}, ${users.isActive}
    `)
    return (rows as unknown as Record<keyof TeamCheckCredit, unknown>[]).map((r) => ({
        ...(r as unknown as TeamCheckCredit),
        isActive: Number(r.isActive) === 1,
        checks: Number(r.checks),
        passed: Number(r.passed),
        weightedScored: Number(r.weightedScored),
        weightedGood: Number(r.weightedGood),
    }))
}
