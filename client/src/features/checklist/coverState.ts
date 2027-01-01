import type { ApprovalCoverRow } from '../../api/approvalCover';
import type { StatePillTone } from '../../components';

export const coverState = (rows: readonly ApprovalCoverRow[]): { tone: StatePillTone; label: string } => {
  if (rows.some((row) => row.active)) return { tone: 'live', label: 'On' };
  if (rows.length > 0) return { tone: 'draft', label: 'Scheduled' };
  return { tone: 'off', label: 'Off' };
};
