import { useState } from 'react';
import { Ban, Check, PauseCircle, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '../../../components';
import { DecisionButtons } from '../../../components/detailActions';
import { DETAIL_FOOTER_CLASS } from '../../../components/detailLayout';
import type { Task } from '../../../api/task';
import { DeclineTaskDialog } from '../DeclineTaskDialog';
import { useApproveTaskAssignmentMutation } from '../hook';
import { TaskFooter, type TaskFooterProps } from '../TaskFooter';
import { CAN_HOLD, FORWARD_LABEL } from '../taskStatusModel';

const HeadDecisionBar = ({ task }: { task: Task }) => {
  const approve = useApproveTaskAssignmentMutation();
  const [declining, setDeclining] = useState(false);
  return (
    <div className={cn(DETAIL_FOOTER_CLASS, 'flex')}>
      <DecisionButtons
        className="flex-1"
        sendBackLabel="Decline"
        sendBackIcon={Ban}
        approving={approve.isPending}
        disabled={approve.isPending}
        onApprove={() => approve.mutate({ id: task.id })}
        onSendBack={() => setDeclining(true)}
      />
      <DeclineTaskDialog task={task} open={declining} onClose={() => setDeclining(false)} />
    </div>
  );
};

/** At most two buttons: this person's next step, and Hold beside it. Every other move is in the status at the top. */
export const PhoneTaskFooter = ({ needsMyDecision, ...footer }: TaskFooterProps & { needsMyDecision: boolean }) => {
  const { task, isWorker, canMove, onAdvance, onHold, isAdvancing } = footer;
  if (needsMyDecision) return <HeadDecisionBar task={task} />;

  const working = canMove && isWorker && (CAN_HOLD.includes(task.status) || task.status === 'on_hold');
  if (!working) return <TaskFooter {...footer} />;

  const finishing = task.status === 'in_progress';
  return (
    <div className={cn(DETAIL_FOOTER_CLASS, 'flex gap-2')}>
      {finishing && onHold && (
        <Button size="lg" variant="outline" className="shrink-0 font-display" disabled={isAdvancing} onClick={onHold}>
          <PauseCircle aria-hidden="true" />
          Hold
        </Button>
      )}
      <Button size="lg" className="min-w-0 flex-1 font-display" isLoading={isAdvancing} onClick={onAdvance}>
        {!isAdvancing && (finishing ? <Check aria-hidden="true" /> : <Play aria-hidden="true" />)}
        {FORWARD_LABEL[task.status]}
      </Button>
    </div>
  );
};
