import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { UPLOADS_BASE } from '../../lib/uploadsBase';
import { toast } from 'sonner';
import { RotateCcw, ShieldCheck, ShieldX } from 'lucide-react';
import { Button, ImageLightbox, NoticeBanner, useConfirm } from '../../components';
import { isViewableKind, mediaKindFromMime, type LightboxItem } from '../../components/imageLightbox';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { CodeChip } from '../../components/codeChip';
import { ActivitySheet } from '../../components/activitySheet';
import { useTaskQuery, useUpdateTaskMutation, useDeleteTaskMutation, useStopRepeatMutation, useAssignableUsersQuery } from './hook';
import { useDepartmentsQuery } from '../tickets/hook';
import { TaskForm } from './TaskForm';
import { TaskDescriptionField } from './TaskDescriptionField';
import { TaskChecklistPanel } from './TaskChecklistPanel';
import { TicketDescription } from '../tickets/detail/TicketDescription';
import { NEXT_STATUS, taskCode } from './taskDisplay';
import { TaskDetailHeader } from './TaskDetailHeader';
import { TaskStatusLine } from './TaskStatusLine';
import { TaskProgress } from './TaskProgress';
import { TaskHandIn } from './TaskHandIn';
import { TaskProperties } from './TaskProperties';
import { TaskFooter, type TaskFooterProps } from './TaskFooter';
import { flushMove, useHeldStatuses, withHeldStatus } from './heldMoves';
import { useQuickMove } from './useQuickMove';
import { taskFlowState } from './taskFlow';
import { PhoneTaskBody } from './phone/PhoneTaskBody';
import { PhoneTaskFooter } from './phone/PhoneTaskFooter';
import { PHONE_PAGE_TINT } from './phone/phoneTaskDisplay';
import { useIsPhone } from '../../lib/useMediaQuery';
import { OWN_SCOPE_ROLES } from '../../api/auth';
import { BACK_STATUS, CAN_HOLD, PUBLISH_REMARK, draftPublishProblem, isBackwardMove } from './taskStatusModel';
import { useTaskMove } from './useTaskMove';
import { TaskStatusRemarkDialog } from './TaskStatusRemarkDialog';
import { TaskAttachments } from './TaskAttachments';
import { taskAssigneeIds } from './cardFields';
import { useAuth } from '../../context/AuthContext';
import type { Task, UpdateTaskPayload } from '../../api/task';
import type { AssignableUser } from '../../api/users';
import { canApproveTicket, isFinalApproval, taskApprovalSubject } from '../../lib/ticketApproval';
import { PhotoReviewContext } from '../checklist/instance/photoReviewContext';
import { useApprovers } from '../checklist/useApprovalCover';
import { TaskApprovalTrail } from './TaskApprovalTrail';
import { TaskHeadDecision } from './TaskHeadDecision';
import { ReopenTaskDialog } from './ReopenTaskDialog';
import { canAssignTask, canEditTaskContent, canMoveTask, canReopenAsRaiser, viewOnlyReason } from './taskPermissions';
import { DETAIL_SHEET_CLASS, DETAIL_BODY_CLASS, DETAIL_GRID_CLASS, DETAIL_MAIN_CLASS, DETAIL_TITLE_CLASS, DETAIL_FOOTER_CLASS } from '../../components/detailLayout';
import { cn } from '@/lib/utils';

type SaveState = 'idle' | 'saving' | 'error';

const useAutoGrow = (value: string) => {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);
  return ref;
};

const NotSaved = ({ onRetry }: { onRetry: () => void }) => (
  <p role="alert" className="flex items-center gap-2 t-meta font-display font-medium text-danger">
    Not saved.
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex items-center h-8 pointer-coarse:h-11 px-2 -my-1 pointer-coarse:-my-2.5 rounded-md font-semibold underline-offset-2 hover:underline cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-danger/40"
    >
      Retry
    </button>
  </p>
);

const useAutoSavedText = (value: string, save: (next: string) => Promise<unknown>) => {
  const [text, setText] = useState(value);
  const [prevValue, setPrevValue] = useState(value);
  const [state, setState] = useState<SaveState>('idle');

  if (value !== prevValue) {
    setPrevValue(value);
    if (state === 'idle') setText(value);
  }

  const commit = (next: string) => {
    setState('saving');
    save(next).then(
      () => {
        setText((cur) => (cur.trim() === next.trim() ? next : cur));
        setState('idle');
      },
      () => setState('error'),
    );
  };

  return { text, setText, state, commit, dirty: state === 'error' || (state === 'idle' && text !== value) };
};

interface EditorProps {
  value: string;
  onSave: (val: string) => Promise<unknown>;
  onDirtyChange: (dirty: boolean) => void;
}

const TitleEditor = ({ value, onSave, onDirtyChange, isViewMode }: EditorProps & { isViewMode: boolean }) => {
  const { text, setText, state, commit, dirty } = useAutoSavedText(value, onSave);
  const [emptyError, setEmptyError] = useState(false);
  const ref = useAutoGrow(text);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  if (isViewMode) {
    return <h2 className={DETAIL_TITLE_CLASS}>{value}</h2>;
  }

  const handleBlur = () => {
    const trimmed = text.trim();
    if (!trimmed) {
      setText(value);
      setEmptyError(true);
      return;
    }
    setEmptyError(false);
    if (trimmed !== value || state === 'error') commit(trimmed);
    else if (text !== value) setText(value);
  };

  return (
    <div className="flex flex-col gap-1 flex-1 min-w-0">
      <textarea
        ref={ref}
        value={text}
        rows={1}
        onChange={(e) => { setText(e.target.value); if (emptyError) setEmptyError(false); }}
        onBlur={handleBlur}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}
        placeholder="Delegation title"
        aria-label="Delegation title"
        aria-invalid={emptyError || state === 'error'}
        className="block t-title font-display font-bold leading-snug w-full px-3 py-1 -ml-3 rounded-md border-0 bg-transparent text-text resize-none overflow-hidden outline-none transition-colors duration-150 ease-out focus:bg-surface-hover/50 focus:ring-2 focus:ring-primary-500/30"
      />
      {emptyError && <p role="alert" className="t-meta font-display font-medium text-danger">Title can't be empty</p>}
      {state === 'error' && <NotSaved onRetry={() => commit(text.trim())} />}
    </div>
  );
};

const PlainDescriptionEditor = ({ value, onSave, onDirtyChange }: EditorProps) => {
  const { text, setText, state, commit, dirty } = useAutoSavedText(value, onSave);
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange]);

  return (
    <div className="flex flex-col gap-1.5">
      <TaskDescriptionField
        value={text}
        onChange={setText}
        onBlur={() => { if (text !== value || state === 'error') commit(text); }}
        rows={3}
        placeholder="Add more detail…"
      />
      {state === 'error' && <NotSaved onRetry={() => commit(text)} />}
    </div>
  );
};

const personName = (u: AssignableUser) => `${u.firstName}${u.lastName ? ` ${u.lastName}` : ''}`;

interface TaskDetailBodyProps {
  task: Task;
  editing: boolean;
  canEditText: boolean;
  /** Said only while editing, to explain which fields are missing. */
  editNote: string | null;
  canAttach: boolean;
  canRemoveFiles: boolean;
  isVerifier: boolean;
  currentUserId?: string;
  nameOf: (id: string | null | undefined) => string | undefined;
  departments: ReturnType<typeof useDepartmentsQuery>['data'];
  saveLabel: string | null;
  onSaveTitle: (title: string) => Promise<unknown>;
  onSaveDescription: (description: string) => Promise<unknown>;
  onDirtyChange: (field: 'title' | 'description', dirty: boolean) => void;
  properties: ReactNode;
  /** Set on a phone while reading. Editing uses the same fields as a wide screen. */
  phone: { needsMyDecision: boolean; frontLine: boolean; onMove?: (status: Task['status']) => void } | null;
}

const TaskDetailBody = ({
  task, editing, canEditText, editNote, canAttach, canRemoveFiles, isVerifier, currentUserId, nameOf, departments,
  saveLabel, onSaveTitle, onSaveDescription, onDirtyChange, properties, phone,
}: TaskDetailBodyProps) => {
  const departmentName = task.departmentId ? departments?.find((d) => d.id === task.departmentId)?.name : undefined;
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const previewItems = useMemo<LightboxItem[]>(() => (task.attachments ?? []).flatMap((a) => {
    const kind = mediaKindFromMime(a.mimeType);
    return isViewableKind(kind) ? [{ src: `${UPLOADS_BASE}${a.url}`, kind, name: a.originalFilename }] : [];
  }), [task.attachments]);
  const onTitleDirty = useCallback((d: boolean) => onDirtyChange('title', d), [onDirtyChange]);
  const onDescriptionDirty = useCallback((d: boolean) => onDirtyChange('description', d), [onDirtyChange]);

  const finished = task.status === 'pending_approval' || task.status === 'done';
  const complaint = task.status === 'done' || task.declinedAt ? null : task.raiserComplaint;
  const sentBackNote = finished || task.verificationNote === complaint ? null : task.verificationNote;
  const closingNote = task.status === 'done' ? task.verificationNote : null;

  const files = (
    <TaskAttachments
      taskId={task.id}
      attachments={task.attachments ?? []}
      canEdit={canAttach}
      canRemove={canRemoveFiles}
      onPreview={setPreviewImage}
    />
  );
  // Once the work is handed in, the photos are the proof, so they come before the details.
  const filesFirst = finished && !!task.attachments?.length;

  const sentBackBanner = (
    <>
      {complaint && (
        <NoticeBanner tone="warning" icon={RotateCcw}>
          <p className="font-bold">{finished ? 'Revised by raiser' : 'Revised by raiser. Please do it again.'}</p>
          <p className="whitespace-pre-wrap break-words">{complaint}</p>
        </NoticeBanner>
      )}
      {sentBackNote && (
        <NoticeBanner tone="warning" icon={ShieldX}>
          <p className="font-bold">Sent back for changes</p>
          <p className="whitespace-pre-wrap break-words">{sentBackNote}</p>
        </NoticeBanner>
      )}
    </>
  );
  const closingBanner = closingNote && (
    <NoticeBanner tone="success" icon={ShieldCheck}>
      <p className="font-bold">{task.autoClosedAt ? 'Approved automatically' : 'Approved'}</p>
      <p className="whitespace-pre-wrap break-words">{closingNote}</p>
    </NoticeBanner>
  );
  const lightbox = <ImageLightbox src={previewImage} items={previewItems} onChange={setPreviewImage} onClose={() => setPreviewImage(null)} />;

  if (phone && !editing) {
    return (
      <>
        <PhoneTaskBody
          task={task}
          departmentName={departmentName}
          currentUserId={currentUserId}
          isVerifier={isVerifier}
          nameOf={nameOf}
          files={files}
          hasFiles={canAttach || !!task.attachments?.length}
          notes={(
            <>
              <TaskHeadDecision task={task} departmentName={departmentName} departments={departments} nameOf={nameOf} buttonsInFooter={phone.needsMyDecision} />
              {sentBackBanner}
              {finished && !task.declinedAt && <TaskHandIn task={task} nameOf={nameOf} />}
              {filesFirst && files}
              {finished && !task.declinedAt && <TaskApprovalTrail task={task} />}
              {closingBanner}
            </>
          )}
          filesFirst={filesFirst}
          {...phone}
        />
        {lightbox}
      </>
    );
  }

  return (
    <>
      <div className={DETAIL_GRID_CLASS}>
        <div className={DETAIL_MAIN_CLASS}>
          <div className="flex flex-col gap-1.5">
            <TitleEditor
              value={task.title}
              isViewMode={!canEditText || !editing}
              onSave={onSaveTitle}
              onDirtyChange={onTitleDirty}
            />
            {saveLabel && editing && <p className="t-meta font-display text-text-muted" role="status">{saveLabel}</p>}

            {canEditText && editing ? (
              <PlainDescriptionEditor
                value={task.description ?? ''}
                onSave={onSaveDescription}
                onDirtyChange={onDescriptionDirty}
              />
            ) : (
              task.description?.trim() && <TicketDescription description={task.description} />
            )}
          </div>

          {editing && editNote && <p className="t-meta text-text-muted">{editNote}</p>}

          <div className={cn('flex flex-col gap-3 empty:hidden sm:gap-4', editing && 'max-lg:hidden')}>
            {!finished && !task.awaitingHeadApproval && !task.declinedAt && <TaskStatusLine task={task} nameOf={nameOf} departmentName={departmentName} />}

            <TaskHeadDecision task={task} departmentName={departmentName} departments={departments} nameOf={nameOf} />

            {sentBackBanner}

            {finished && !task.declinedAt && <TaskHandIn task={task} nameOf={nameOf} />}
            {filesFirst && files}
            {finished && !task.declinedAt && <TaskApprovalTrail task={task} />}

            {closingBanner}
          </div>
        </div>

        {properties}

        <div className={cn(DETAIL_MAIN_CLASS, editing && 'max-lg:hidden')}>
          {!filesFirst && files}

          {(task.checklists?.length ?? 0) > 0 && (
            <TaskChecklistPanel
              taskId={task.id}
              checklists={task.checklists ?? []}
              isAdmin={isVerifier}
              currentUserId={currentUserId}
              workerIds={taskAssigneeIds(task)}
            />
          )}

          {!task.declinedAt && <TaskProgress task={task} nameOf={nameOf} />}
          <span className="sm:hidden"><CodeChip code={taskCode(task.id)} noun="delegation" /></span>
        </div>
      </div>

      {lightbox}
    </>
  );
};

interface TaskDetailProps {
  task: Task;
  onClose: () => void;
  initialMode?: 'view' | 'edit';
}

export const TaskDetail = ({ task: initialTask, onClose, initialMode = 'view' }: TaskDetailProps) => {
  const { data: fresh } = useTaskQuery(initialTask.id);
  const task = withHeldStatus(fresh ?? initialTask, useHeldStatuses());
  const isPhone = useIsPhone();
  const quickMove = useQuickMove();
  const { user } = useAuth();
  const frontLine = !!user && OWN_SCOPE_ROLES.includes(user.role);
  const approvers = useApprovers();

  const [sendingAgain, setSendingAgain] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [advanceTo, setAdvanceTo] = useState<Task['status'] | null>(null);
  const [editWanted, setEditWanted] = useState(initialMode === 'edit');
  const [activityOpen, setActivityOpen] = useState(false);
  const [dirtyFields, setDirtyFields] = useState<{ title: boolean; description: boolean }>({ title: false, description: false });
  const handleDirtyChange = useCallback((field: 'title' | 'description', dirty: boolean) => {
    setDirtyFields((prev) => (prev[field] === dirty ? prev : { ...prev, [field]: dirty }));
  }, []);

  const isPC = user?.role === 'PC';

  const canMove = canMoveTask(task, user);
  const raiserCanReopen = canReopenAsRaiser(task, user);
  const isViewOnly = !canEditTaskContent(task, user);
  const isVerifier = isPC || user?.role === 'ADMIN';
  const canReassign = !frontLine && !isPC;
  const canAssign = canReassign && canAssignTask(task, user);
  const canEditText = !isViewOnly;
  const canEdit = canEditText || canAssign;
  const isWorker = !!user && taskAssigneeIds(task).includes(user.id);
  const canAttach = user?.role !== 'APPROVAL_MANAGER' && (
    user?.role === 'ADMIN' || user?.role === 'PC' || task.userId === user?.id || isWorker
  );
  const canRemoveFiles = canAttach && ((task.status !== 'done' && task.status !== 'pending_approval') || user?.role === 'ADMIN');
  const nextStatus = NEXT_STATUS[task.status as keyof typeof NEXT_STATUS];

  const fieldMutation = useUpdateTaskMutation({ silent: true });
  const textMutation = useUpdateTaskMutation({ silent: true, quietErrors: true });
  const statusMutation = useUpdateTaskMutation({ silent: true });
  const move = useTaskMove(() => setAdvanceTo(null));
  /** On a phone, starting and resuming need no popup: they happen at once, with an Undo. */
  const requestMove = (toStatus: Task['status']) => {
    if (raiserCanReopen && isBackwardMove(task.status, toStatus)) { setReopening(true); return; }
    if (isPhone && quickMove(task, toStatus)) return;
    // The next step settles the last one, so its Undo does not stay over the popup.
    void flushMove(task.id);
    setAdvanceTo(toStatus);
  };
  const deleteMutation = useDeleteTaskMutation();
  const stopRepeatMutation = useStopRepeatMutation();
  const confirm = useConfirm();
  const { data: allUsers, isLoading: isLoadingUsers } = useAssignableUsersQuery();
  const { data: departments, isLoading: isLoadingDepts } = useDepartmentsQuery();

  const handleUpdate = (payload: UpdateTaskPayload) => {
    fieldMutation.mutate({ id: task.id, payload });
  };

  // The editors stay open while a change is saving, and after a failed save, so typed words are never lost.
  const editing = canEdit && (editWanted || textMutation.isPending || textMutation.isError);

  const saveTitle = (title: string) => textMutation.mutateAsync({ id: task.id, payload: { title } });
  const saveDescription = (description: string) => textMutation.mutateAsync({ id: task.id, payload: { description } });

  const changeDepartment = async (departmentId: string | null) => {
    if (departmentId === (task.departmentId ?? null)) return;
    const current = taskAssigneeIds(task);
    const outside = departmentId
      ? current.filter((id) => allUsers?.find((u) => u.id === id)?.departmentId !== departmentId)
      : [];
    if (!outside.length) {
      handleUpdate({ departmentId });
      return;
    }
    const deptName = departments?.find((d) => d.id === departmentId)?.name ?? 'that department';
    const names = outside.map((id) => {
      const u = allUsers?.find((p) => p.id === id);
      return u ? personName(u) : 'Someone';
    }).join(', ');
    const ok = await confirm({
      title: `Move to ${deptName}?`,
      description: `${names} ${outside.length === 1 ? 'is' : 'are'} not in ${deptName} and will be taken off this delegation.`,
      confirmLabel: 'Move and take off',
      cancelLabel: 'Keep as is',
    });
    if (!ok) return;
    const kept = current.filter((id) => !outside.includes(id));
    handleUpdate({ departmentId, assigneeId: kept[0] ?? null, additionalAssigneeIds: kept.slice(1) });
  };

  const publish = () => {
    const problem = draftPublishProblem(task);
    if (problem) {
      toast.error(problem);
      return;
    }
    statusMutation.mutate(
      { id: task.id, payload: { status: 'todo', statusRemark: PUBLISH_REMARK } },
      { onSuccess: () => toast.success('Delegation published') },
    );
  };

  const anyFieldSaving = fieldMutation.isPending || textMutation.isPending;
  const anySaved = fieldMutation.isSuccess || textMutation.isSuccess;
  const saveLabel = !canEditText ? null : anyFieldSaving ? 'Saving…' : anySaved ? 'Saved' : null;

  const dirty = dirtyFields.title || dirtyFields.description;
  const requestClose = async () => {
    if (!dirty) return onClose();
    const ok = await confirm({
      title: 'Discard changes?',
      description: 'Your edits to this delegation will be lost.',
      confirmLabel: 'Discard',
      cancelLabel: 'Keep editing',
      variant: 'danger',
    });
    if (ok) onClose();
  };
  const askDelete = async () => {
    const ok = await confirm({
      title: 'Delete this delegation?',
      description: 'It is removed from the lists.',
      confirmLabel: 'Delete',
      variant: 'danger',
    });
    if (ok) deleteMutation.mutate(task.id, { onSuccess: onClose });
  };
  const canStopRepeat = !!task.seriesId && (task.userId === user?.id || user?.role === 'ADMIN' || user?.role === 'PC');
  const askStopRepeat = async () => {
    if (!task.seriesId) return;
    const ok = await confirm({
      title: 'Stop this repeat?',
      description: 'No new delegations will be made from it. The ones already made stay as they are.',
      confirmLabel: 'Stop repeat',
      cancelLabel: 'Keep repeating',
      variant: 'danger',
    });
    if (ok) stopRepeatMutation.mutate(task.seriesId);
  };
  const nameOf = (id: string | null | undefined) => {
    const person = id ? allUsers?.find((u) => u.id === id) : undefined;
    return person ? personName(person) : undefined;
  };
  const needsMyDecision = taskFlowState(task, user).needsMyDecision;
  const footerProps: TaskFooterProps = {
    task,
    canMove,
    isWorker,
    canApprove: canApproveTicket(approvers, taskApprovalSubject(task)),
    finalApproval: isFinalApproval(approvers, task),
    nextStatus,
    onAdvance: () => {
      if (task.status === 'draft') publish();
      else if (nextStatus) requestMove(nextStatus);
    },
    onHold: CAN_HOLD.includes(task.status) ? () => requestMove('on_hold') : null,
    onBack: BACK_STATUS[task.status] && !frontLine && !raiserCanReopen ? () => requestMove(BACK_STATUS[task.status] as Task['status']) : null,
    onReopen: raiserCanReopen ? () => setReopening(true)
      : task.status === 'done' && user?.role === 'ADMIN' ? () => requestMove('in_progress') : null,
    onSendAgain: task.declinedAt && task.userId === user?.id ? () => setSendingAgain(true) : null,
    isAdvancing: statusMutation.isPending || move.isMoving,
    onClose,
  };
  const sheetRef = useRef<HTMLDivElement>(null);

  return (
    <Sheet open onOpenChange={(v) => { if (!v) void requestClose(); }}>
      <SheetContent
        showCloseButton={false}
        ref={sheetRef}
        onInteractOutside={(e) => { if (dirty) e.preventDefault(); }}
        onOpenAutoFocus={(e) => { e.preventDefault(); sheetRef.current?.focus({ preventScroll: true }); }}
        className={cn(DETAIL_SHEET_CLASS, 'max-sm:border-l-0')}
      >
        <TaskDetailHeader
          task={task}
          raisedBy={task.userId === user?.id ? 'You' : nameOf(task.userId)}
          onShowActivity={() => setActivityOpen(true)}
          onEdit={canEdit ? () => setEditWanted(!editing) : undefined}
          editing={editing}
          onDelete={user?.role === 'ADMIN' ? () => void askDelete() : undefined}
          isDeleting={deleteMutation.isPending}
          onStopRepeat={canStopRepeat ? () => void askStopRepeat() : undefined}
        />

        <div className={isPhone && !editing ? cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', PHONE_PAGE_TINT) : DETAIL_BODY_CLASS}>
          <PhotoReviewContext.Provider value={task.status === 'pending_approval' && canApproveTicket(approvers, taskApprovalSubject(task)) ? { kind: 'task', ownerId: task.id } : null}>
          <TaskDetailBody
            task={task}
            editing={editing}
            canEditText={canEditText}
            editNote={viewOnlyReason(task, user)}
            canAttach={canAttach}
            canRemoveFiles={canRemoveFiles}
            isVerifier={isVerifier}
            currentUserId={user?.id}
            nameOf={nameOf}
            departments={departments}
            saveLabel={saveLabel}
            onSaveTitle={saveTitle}
            onSaveDescription={saveDescription}
            onDirtyChange={handleDirtyChange}
            phone={isPhone ? { needsMyDecision, frontLine, onMove: canMove ? requestMove : undefined } : null}
            properties={(
              <TaskProperties
                task={task}
                currentUserId={user?.id}
                editing={editing}
                canEditDetails={!isViewOnly}
                canAssign={canAssign}
                canReassign={canReassign}
                canCreateLabels={isVerifier}
                nameOf={nameOf}
                allUsers={allUsers}
                isLoadingUsers={isLoadingUsers}
                departments={departments}
                isLoadingDepts={isLoadingDepts}
                onUpdate={handleUpdate}
                onChangeDepartment={(id) => void changeDepartment(id)}
              />
            )}
          />
          </PhotoReviewContext.Provider>
        </div>

        {editing && task.status !== 'draft' ? (
          <div className={cn(DETAIL_FOOTER_CLASS, 'flex justify-end')}>
            <Button size="sm" className="font-display max-sm:flex-1" isLoading={anyFieldSaving} onClick={() => setEditWanted(false)}>Done</Button>
          </div>
        ) : (
          isPhone ? <PhoneTaskFooter {...footerProps} needsMyDecision={needsMyDecision} /> : <TaskFooter {...footerProps} />
        )}

        <ActivitySheet entityType="Task" entityId={task.id} code={taskCode(task.id)} open={activityOpen} onOpenChange={setActivityOpen} />
      </SheetContent>

      {sendingAgain && (
        <TaskForm
          onClose={() => setSendingAgain(false)}
          prefill={{ title: task.title, description: task.description, priority: task.priority, departmentId: task.departmentId }}
        />
      )}

      {reopening && <ReopenTaskDialog task={task} onClose={() => setReopening(false)} />}

      {advanceTo && (
        <TaskStatusRemarkDialog
          task={task}
          toStatus={advanceTo}
          isSubmitting={move.isMoving}
          isUploading={move.isUploading}
          progress={move.progress}
          onCancel={() => { if (!move.isMoving) setAdvanceTo(null); }}
          onConfirm={(statusRemark, files) => void move.commit({ task, toStatus: advanceTo }, statusRemark, files)}
        />
      )}

    </Sheet>
  );
};
