type NamedRun = { scoringMode?: string | null }

/** What to call a run in a message: an audit is scored in marks, everything else is a checklist. */
export const runNoun = (run: NamedRun): "audit" | "checklist" => (isAuditRun(run) ? "audit" : "checklist")

/** Whether a run is an audit, which carries marks and finishes on them. */
export const isAuditRun = (run: NamedRun): boolean => run.scoringMode === "POINTS"

/** An audit that finished when it was handed in, so nobody has approved it. */
export const isFinishedOnMarks = (run: NamedRun & { verificationStatus: string; verifiedAt?: Date | null }): boolean =>
    isAuditRun(run) && run.verificationStatus === "APPROVED" && !run.verifiedAt

/** Why a run can't be sent in: it already was, and may be approved by now. */
export const alreadyInMessage = (run: Parameters<typeof isFinishedOnMarks>[0]): string =>
    `This ${runNoun(run)} ${run.verificationStatus === "APPROVED" && !isFinishedOnMarks(run) ? "is already approved" : "has already been submitted"}.`
