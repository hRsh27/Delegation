/** Why the work has stopped, in one line under a card or a row. */
export const HoldReasonLine = ({ reason }: { reason?: string | null }) =>
  reason?.trim() ? (
    <span className="line-clamp-1 break-all t-meta text-text-secondary" title={reason}>
      <span className="font-semibold">On hold:</span> {reason}
    </span>
  ) : null;
