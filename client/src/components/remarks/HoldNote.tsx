import { PauseCircle } from 'lucide-react';
import { formatDayTime } from '../../lib/dateFormat';
import { NoticeBanner } from '../noticeBanner';

interface HoldNoteProps {
  since?: string;
  by?: string;
  reason?: string | null;
  late?: string | null;
}

/** Why the work has stopped, at the top of a ticket or a delegation. */
export const HoldNote = ({ since, by, reason, late }: HoldNoteProps) => (
  <NoticeBanner tone="warning" icon={PauseCircle}>
    <p className="font-bold break-words">{by ? `Put on hold by ${by}` : 'On hold'}{since && `, ${formatDayTime(new Date(since))}`}</p>
    <p className="whitespace-pre-wrap break-words">{reason?.trim() || 'No reason was written.'}</p>
    {late && <p className="font-semibold text-danger">{late}</p>}
  </NoticeBanner>
);
