export type DepartmentPolicy = { naAllowed: boolean; galleryAllowed: boolean; naCommentRequired: boolean };

/** One department's or store's N/A switches. */
export type NaSource = { naAllowed: boolean; naCommentRequired: boolean };

/**
 * Whether marking a question N/A needs a reason. Only departments and stores that switch N/A on have a say,
 * and "comment needed" wins: one of them asking for a reason is enough. With none switched on, a reason
 * stays required, as it always was.
 */
export const naCommentRequiredFor = (sources: readonly NaSource[]): boolean => {
    const on = sources.filter((s) => s.naAllowed);
    return on.length === 0 || on.some((s) => s.naCommentRequired);
};

/**
 * The checklist switches of the run's departments and stores: "N/A allowed" lets staff mark any question
 * not applicable (photo or not), "comment needed" decides whether that takes a reason, and "gallery allowed"
 * (departments only) lets them upload a photo instead of taking a live one.
 */
export const applyDepartmentPolicy = <T extends { requiresLivePhoto: boolean; allowNotApplicable: boolean }>(
    item: T,
    policy: DepartmentPolicy,
): T & { naCommentRequired: boolean } => ({
    ...item,
    requiresLivePhoto: policy.galleryAllowed ? false : item.requiresLivePhoto,
    allowNotApplicable: policy.naAllowed ? true : item.allowNotApplicable,
    naCommentRequired: policy.naCommentRequired,
});
