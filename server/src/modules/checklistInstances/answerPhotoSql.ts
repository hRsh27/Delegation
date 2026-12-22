import { sql } from "drizzle-orm"
import { checklistInstanceImages } from "../../db/schema/index.js"
import { FAILED_PHOTO_SQL } from "../checklistInstanceImages/photoFailure.js"

const asksPhoto = (column: "yesActions" | "noActions") =>
    sql.raw(`JSON_CONTAINS(COALESCE(cii.${column}, JSON_ARRAY()), JSON_QUOTE('REQUIRE_PHOTO'))`)

/**
 * A Yes/No or Pass/Fail answer whose rule asks for a photo, read off the `cii` alias. A photo rule on
 * No binds Yes too, the same as conditionalPhotoOwed.
 */
export const ANSWER_PHOTO_ASKED_SQL = sql`(cii.isNotApplicable = 0 AND cii.itemType IN ('YES_NO', 'PASS_FAIL') AND (
    (cii.booleanAnswer = 'YES' AND (${asksPhoto("yesActions")} OR ${asksPhoto("noActions")}))
    OR (cii.booleanAnswer = 'NO' AND ${asksPhoto("noActions")})
))`

/** Clear photos taken for the answer given; only live ones when the question asks for live. */
export const ANSWER_PHOTO_COUNT_SQL = sql`(SELECT COUNT(*) FROM ${checklistInstanceImages} aim
    WHERE aim.checklistInstanceItemId = cii.id AND aim.purpose = CONCAT('CONDITIONAL_', cii.booleanAnswer)
    AND (cii.requiresLivePhoto = 0 OR aim.captureMethod = 'LIVE') AND NOT ${FAILED_PHOTO_SQL("aim")})`
