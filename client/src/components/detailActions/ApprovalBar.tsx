import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { DETAIL_FOOTER_CLASS } from '../detailLayout';

/** The bottom bar while the work waits for this person's approval. */
export const ApprovalBar = ({ finalApproval = true, children }: { finalApproval?: boolean; children: ReactNode }) => (
  <div className={cn(DETAIL_FOOTER_CLASS, 'flex items-center justify-between gap-4')}>
    <p className="t-meta text-text-muted max-sm:hidden">{finalApproval ? 'Approving closes it.' : 'The other department heads still have to approve.'}</p>
    {children}
  </div>
);
