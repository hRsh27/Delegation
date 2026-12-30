import { useCallback, useState, type ReactNode } from 'react';
import type { ChecklistInstance } from '../../../../api/checklistInstances';
import { haptic } from '../../../../lib/haptics';
import { isPointsScored } from '../../pointsScore';
import { AuditCompletedDialog } from './AuditCompletedDialog';

/** What follows a run being sent in: an audit shows its result first, a checklist leaves straight away. */
export const useAuditCompleted = (leave: () => void): { onSubmitted: (run: ChecklistInstance) => void; popup: ReactNode } => {
  const [run, setRun] = useState<ChecklistInstance | null>(null);
  const [open, setOpen] = useState(false);

  const onSubmitted = useCallback((submitted: ChecklistInstance) => {
    if (!isPointsScored(submitted)) {
      leave();
      return;
    }
    haptic('success');
    setRun(submitted);
    setOpen(true);
  }, [leave]);

  const close = () => setOpen(false);
  return {
    onSubmitted,
    // The run stays while the popup slides away, so it doesn't empty on the way out.
    popup: run && <AuditCompletedDialog run={run} open={open} onSeeAnswers={close} onDone={() => { close(); leave(); }} />,
  };
};
