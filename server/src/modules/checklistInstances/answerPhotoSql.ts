import { sql, type SQL } from "drizzle-orm"
import {
    checklistInstanceImages,
    checklistInstanceItemSubmissionAccessories,
    checklistInstanceItemSubmissionImages,
    checklistInstanceItemSubmissions,
} from "../../db/schema/index.js"
import { FAILED_PHOTO_SQL } from "../checklistInstanceImages/photoFailure.js"

const columnsOf = (alias: string) => (column: string) => sql.raw(`${alias}.${column}`)

/**
 * A Yes/No or Pass/Fail answer whose rule asks for a photo, read off an item alias. A photo rule on
 * No binds Yes too, the same as conditionalPhotoOwed.
 */
const answerPhotoAskedOn = (alias: string): SQL => {
    const c = columnsOf(alias)
    const asks = (column: "yesActions" | "noActions") => sql`JSON_CONTAINS(COALESCE(${c(column)}, JSON_ARRAY()), JSON_QUOTE('REQUIRE_PHOTO'))`
    return sql`(${c("isNotApplicable")} = 0 AND ${c("itemType")} IN ('YES_NO', 'PASS_FAIL') AND (
    (${c("booleanAnswer")} = 'YES' AND (${asks("yesActions")} OR ${asks("noActions")}))
    OR (${c("booleanAnswer")} = 'NO' AND ${asks("noActions")})
))`
}

/** Clear photos of one purpose on an item; only live ones when the question asks for live. */
const clearPhotosOn = (alias: string, purpose: SQL): SQL => {
    const c = columnsOf(alias)
    return sql`(SELECT COUNT(*) FROM ${checklistInstanceImages} aim
    WHERE aim.checklistInstanceItemId = ${c("id")} AND aim.purpose = ${purpose}
    AND (${c("requiresLivePhoto")} = 0 OR aim.captureMethod = 'LIVE') AND NOT ${FAILED_PHOTO_SQL("aim")})`
}

const answerPhotosOn = (alias: string): SQL => clearPhotosOn(alias, sql`CONCAT('CONDITIONAL_', ${columnsOf(alias)("booleanAnswer")})`)

export const ANSWER_PHOTO_ASKED_SQL = answerPhotoAskedOn("cii")

export const ANSWER_PHOTO_COUNT_SQL = answerPhotosOn("cii")

/** Someone on a team check is checked but still owes a photo: personPhotosOwed, in SQL. */
const teamCheckOwesPhotoOn = (alias: string): SQL => {
    const c = columnsOf(alias)
    return sql`EXISTS (
        SELECT 1 FROM ${checklistInstanceItemSubmissions} psu
        WHERE psu.itemId = ${c("id")} AND psu.isDone = 1 AND psu.isNotApplicable = 0
          AND (${c("auditPhotoOnlyOnMiss")} = 0 OR EXISTS (
              SELECT 1 FROM ${checklistInstanceItemSubmissionAccessories} pac WHERE pac.submissionId = psu.id AND pac.checked = 0
          ))
          AND (SELECT COUNT(*) FROM ${checklistInstanceItemSubmissionImages} pim
               WHERE pim.submissionId = psu.id AND pim.purpose = 'UNIFORM' AND (${c("requiresLivePhoto")} = 0 OR pim.captureMethod = 'LIVE'))
              < GREATEST(1, ${c("requiredImageCount")})
    )`
}

/**
 * An answered question that still owes its photo, off an item alias and its run's alias. Nothing is submitted with a
 * photo missing, so only a run still to be submitted is looked at. Keep in step with the submit check and with the client's photoOwed.ts.
 */
export const photoOwedOn = (item: string, run: string): SQL => {
    const c = columnsOf(item)
    return sql`(${columnsOf(run)("verificationStatus")} IN ('NOT_SUBMITTED', 'REJECTED')
        AND ${c("isDone")} = 1 AND ${c("isNotApplicable")} = 0 AND ${c("waivedAt")} IS NULL
        AND (CASE WHEN ${c("itemType")} = 'AUDIT' THEN ${teamCheckOwesPhotoOn(item)}
            ELSE (${c("requiredImageCount")} > 0 AND ${clearPhotosOn(item, sql`'GENERAL'`)} < ${c("requiredImageCount")})
                OR (${answerPhotoAskedOn(item)} AND ${answerPhotosOn(item)} < 1) END))`
}

/** Answered, with every photo it asks for: what counts as done in every score. */
export const doneWithPhotoOn = (item: string, run: string): SQL => sql`(${columnsOf(item)("isDone")} = 1 AND NOT ${photoOwedOn(item, run)})`
