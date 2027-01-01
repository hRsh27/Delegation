import type { ReactNode } from 'react';
import { runsDelegations } from '../taskPermissions';
import { CodeChip } from '../../../components/codeChip';
import { ItemScoreCard } from '../../../components/itemScoreCard/ItemScoreCard';
import { useAuth } from '../../../context/AuthContext';
import type { Task } from '../../../api/task';
import { taskScore } from '../../../lib/itemScore';
import { taskAssigneeIds } from '../cardFields';
import { taskCode } from '../taskDisplay';
import { TaskProgress } from '../TaskProgress';
import { PhoneTaskChecklist } from './PhoneTaskChecklist';
import { PhoneTaskFacts } from './PhoneTaskFacts';
import { PhoneTaskSummary } from './PhoneTaskSummary';

const SECTION_CLASS = 'flex flex-col gap-3 bg-surface px-4 py-3 empty:hidden';

interface PhoneTaskBodyProps {
  task: Task;
  departmentName?: string;
  currentUserId?: string;
  needsMyDecision: boolean;
  frontLine: boolean;
  isVerifier: boolean;
  nameOf: (id: string | null | undefined) => string | undefined;
  onMove?: (status: Task['status']) => void;
  /** Decisions and notes on it: the head's answer, why it is on hold, sent back, handed in, approved. */
  notes: ReactNode;
  remarks: ReactNode;
  files: ReactNode;
  hasFiles: boolean;
  /** The files are already among the notes. */
  filesFirst: boolean;
}

/** A delegation read on a phone: full-width white sections on the page, one under the other. */
export const PhoneTaskBody = ({
  task, departmentName, currentUserId, needsMyDecision, frontLine, isVerifier, nameOf, onMove, notes, remarks, files, hasFiles, filesFirst,
}: PhoneTaskBodyProps) => {
  const canDelete = runsDelegations(useAuth().user);
  const scored = !task.declinedAt && !task.awaitingHeadApproval && task.status !== 'draft';
  return (
    <div className="flex flex-col gap-3 pb-3">
      <PhoneTaskSummary task={task} currentUserId={currentUserId} needsMyDecision={needsMyDecision} frontLine={frontLine} nameOf={nameOf} onMove={onMove} />

      <div className={SECTION_CLASS}>{notes}</div>

      {hasFiles && !filesFirst && <div className={SECTION_CLASS}>{files}</div>}

      <div className={SECTION_CLASS}>{remarks}</div>

      {task.checklists?.map((checklist) => (
        <PhoneTaskChecklist
          key={checklist.id}
          checklist={checklist}
          taskId={task.id}
          isAdmin={isVerifier}
          canDelete={canDelete}
          currentUserId={currentUserId}
          workerIds={taskAssigneeIds(task)}
        />
      ))}

      <section aria-label="Delegation details" className="bg-surface pl-4">
        <PhoneTaskFacts task={task} departmentName={departmentName} currentUserId={currentUserId} nameOf={nameOf} />
      </section>

      {(scored || !task.declinedAt) && (
        <div className={SECTION_CLASS}>
          {scored && <ItemScoreCard scoreAt={(now) => taskScore(task, now)} noun="delegation" />}
          {!task.declinedAt && <TaskProgress task={task} nameOf={nameOf} />}
        </div>
      )}
      <div className="px-4"><CodeChip code={taskCode(task.id)} noun="delegation" /></div>
    </div>
  );
};
