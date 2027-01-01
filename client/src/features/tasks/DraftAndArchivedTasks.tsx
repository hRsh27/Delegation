import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { Archive, ArrowUpRight, FileEdit, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useConfirm } from '../../components';
import { useAuth } from '../../context/AuthContext';
import { runsDelegations } from './taskPermissions';
import { useArchivedTasksQuery, useDiscardDraftMutation, useDraftTasksQuery, usePublishDraftTaskMutation, useRestoreTaskMutation } from './hook';
import { draftPublishProblem } from './taskStatusModel';
import { TaskDetail } from './TaskDetail';
import { TaskShelf } from './TaskShelf';
import type { Task } from '../../api/task';

const savedAt = (task: Task) => task.updatedAt;
const deletedAt = (task: Task) => task.deletedAt ?? task.updatedAt;

export const DraftDelegationsPage = () => {
  const navigate = useNavigate();
  const confirm = useConfirm();
  const query = useDraftTasksQuery();
  const publishing = usePublishDraftTaskMutation();
  const discarding = useDiscardDraftMutation();
  const [selected, setSelected] = useState<Task | null>(null);
  const [problem, setProblem] = useState<{ id: string; text: string } | null>(null);

  const publish = (task: Task) => {
    const missing = draftPublishProblem(task);
    setProblem(missing ? { id: task.id, text: missing } : null);
    if (!missing) publishing.mutate(task.id);
  };

  const discard = async (task: Task) => {
    const ok = await confirm({
      title: 'Discard this draft?',
      description: 'It was never published, so nobody else has seen it.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (ok) discarding.mutate(task.id);
  };

  const busyId = (publishing.isPending && publishing.variables) || (discarding.isPending && discarding.variables) || null;

  return (
    <>
      <TaskShelf
        title="Draft delegations"
        storageKey="view:task-drafts"
        query={query}
        errorMessage="We couldn't load your drafts. Check your connection and try again."
        empty={{
          icon: FileEdit,
          title: 'No drafts',
          description: 'Tap Save as draft on a new delegation and it waits here until you publish it. Only you can see it.',
          action: { label: 'New delegation', icon: Plus, onClick: () => void navigate('/tasks?create=1', { viewTransition: true }) },
        }}
        dateLabel="Saved"
        dateOf={savedAt}
        actions={[
          { label: 'Publish', icon: ArrowUpRight, run: publish, kind: 'main' },
          { label: 'Edit', icon: Pencil, run: setSelected },
          { label: 'Discard', icon: Trash2, run: (task) => void discard(task), kind: 'danger' },
        ]}
        onOpen={setSelected}
        busyId={busyId}
        problem={problem}
      />
      {selected && <TaskDetail task={selected} onClose={() => setSelected(null)} initialMode={selected.status === 'draft' ? 'edit' : 'view'} />}
    </>
  );
};

export const ArchivedDelegationsPage = () => {
  const { user } = useAuth();
  if (!user) return null;
  if (!runsDelegations(user)) return <Navigate to="/tasks" replace />;
  return <ArchivedDelegationsList />;
};

const ArchivedDelegationsList = () => {
  const query = useArchivedTasksQuery();
  const restoring = useRestoreTaskMutation();

  return (
    <TaskShelf
      title="Archived delegations"
      storageKey="view:task-archive"
      query={query}
      errorMessage="We couldn't load the archive. Check your connection and try again."
      empty={{ icon: Archive, title: 'Nothing archived', description: 'Deleted delegations wait here, so you can bring them back if you need them.' }}
      dateLabel="Deleted"
      dateOf={deletedAt}
      showStatus
      actions={[{ label: 'Restore', icon: RotateCcw, run: (task) => restoring.mutate(task.id), kind: 'main' }]}
      busyId={restoring.isPending ? restoring.variables : null}
    />
  );
};
