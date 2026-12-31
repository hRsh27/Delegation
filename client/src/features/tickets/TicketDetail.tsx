import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Ban, ShieldCheck, ShieldX } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useConfirm } from '@/components/confirmDialog';
import { UPLOADS_BASE } from '../../lib/uploadsBase';
import { Button, ImageLightbox, NoticeBanner } from '../../components';
import { CodeChip } from '../../components/codeChip';
import {
  DETAIL_BODY_CLASS, DETAIL_FOOTER_CLASS, DETAIL_GRID_CLASS, DETAIL_MAIN_CLASS, DETAIL_SHEET_CLASS, DETAIL_TITLE_CLASS,
} from '../../components/detailLayout';
import { DetailStatusLine } from '../../components/detailLines';
import { HoldNote } from '../../components/remarks';
import { isViewableKind, mediaKindFromMime, type LightboxItem } from '../../components/imageLightbox';
import { useAuth } from '../../context/AuthContext';
import { leadsDepartment } from '../../lib/departmentHead';
import { errorMessage } from '../../lib/queryHelpers';
import { canApproveTicket, isFinalApproval } from '../../lib/ticketApproval';
import { useSharedNow } from '../../lib/useSharedNow';
import { useApprovers } from '../checklist/useApprovalCover';
import { PhotoReviewContext } from '../checklist/instance/photoReviewContext';
import { useCategoriesQuery } from '../settings/hook';
import {
  useAddTicketStatusUpdateMutation,
  useAssignableUsersQuery,
  useDeclineTicketMutation,
  useDeleteTicketMutation,
  useDepartmentsQuery,
  useReopenDeclinedMutation,
  useStoresQuery,
  useTicketQuery,
  useUpdateTicketMutation,
  useVerifyTicketMutation,
} from './hook';
import { ChecklistPanel } from './ChecklistPanel';
import { canClaim, isAwaitingClaim } from './claim/ticketClaim';
import { DeclineTicketDialog } from './detail/DeclineTicketDialog';
import { RedirectTicketDialog } from './detail/RedirectTicketDialog';
import { TicketActivitySheet } from './detail/TicketActivitySheet';
import { TicketApprovalTrail } from './detail/TicketApprovalTrail';
import { TicketAttachments } from './detail/TicketAttachments';
import { TicketDescription } from './detail/TicketDescription';
import { TicketDetailHeader } from './detail/TicketDetailHeader';
import { TicketEditForm } from './detail/TicketEditForm';
import { TicketFooter } from './detail/TicketFooter';
import { TicketHandIn } from './detail/TicketHandIn';
import { TicketHeadDecision } from './detail/TicketHeadDecision';
import { TicketRemarks } from './detail/TicketRemarks';
import { TicketProperties } from './detail/TicketProperties';
import { ticketHandInOf, ticketHoldOf, ticketWaitingLine } from './detail/ticketStatusModel';
import { TicketStatusHistory } from './detail/TicketStatusHistory';
import { ticketCode } from './ticketDisplay';
import { TicketForm } from './TicketForm';
import { canChangeTicket, canWithdrawTicket } from './ticketPermissions';
import { TicketStatusRemarkDialog } from './TicketStatusRemarkDialog';
import { OWN_SCOPE_ROLES, type Role } from '../../api/auth';
import { RESTRICTED_STATUSES, type CaptureMethod, type RestrictedStatus, type Ticket, type TicketAttachment, type TicketStatus } from '../../api/ticket';
import type { AssignableUser } from '../../api/users';

interface TicketDetailProps {
  ticket: Ticket;
  onClose: () => void;
}

const EDIT_FORM_ID = 'ticket-edit-form';

const ROUTING_ROLES: readonly Role[] = ['ADMIN', 'PC', 'MANAGER', 'SENIOR'];
const MOVABLE_STATUSES: readonly TicketStatus[] = ['OPEN', 'IN_PROGRESS', 'ON_HOLD'];

export const TicketDetail = ({ ticket: initialTicket, onClose }: TicketDetailProps) => {
  const { data: fresh, isPending } = useTicketQuery(initialTicket.id);
  const ticket = fresh ?? initialTicket;

  const { user: currentUser } = useAuth();
  const approvers = useApprovers();
  const role = currentUser?.role;
  const isAdmin = role === 'ADMIN' || role === 'PC';
  const isVerifier = isAdmin;
  const coverLeadership = approvers.some((a) => a.role === 'ADMIN' || a.role === 'PC');
  const ownScope = !!role && OWN_SCOPE_ROLES.includes(role);
  const canChangeStatus = canChangeTicket(currentUser, ticket);
  const canEdit = canChangeStatus && ticket.status !== 'CLOSED';
  const canRoute = canEdit && !!role && ROUTING_ROLES.includes(role);
  const canWithdraw = !!fresh && canWithdrawTicket(currentUser, ticket);
  const canRemovePhoto = (a: TicketAttachment) =>
    role === 'ADMIN' || (canEdit && !a.statusUpdateId);

  const updateMut = useUpdateTicketMutation();
  const editMut = useUpdateTicketMutation({ inlineError: true });
  const deleteMut = useDeleteTicketMutation({ withdraw: !isAdmin });
  const verifyMut = useVerifyTicketMutation();
  const declineMut = useDeclineTicketMutation();
  const reopenMut = useReopenDeclinedMutation();
  const [declining, setDeclining] = useState(false);

  const { data: assignableUsers } = useAssignableUsersQuery(ticket.departmentId ?? undefined);
  const { data: departments } = useDepartmentsQuery();
  const assigneeOptions: AssignableUser[] | undefined = ticket.assignee && assignableUsers && !assignableUsers.some(u => u.id === ticket.assignee!.id)
    ? [...assignableUsers, { id: ticket.assignee.id, firstName: ticket.assignee.firstName, lastName: null, email: ticket.assignee.email, role: ticket.assignee.role as Role, departmentId: null }]
    : assignableUsers;
  const departmentName = ticket.departmentId ? departments?.find(d => d.id === ticket.departmentId)?.name : undefined;
  const { data: stores } = useStoresQuery();
  const { data: categories } = useCategoriesQuery();
  const storeName = ticket.storeId ? stores?.find(s => s.id === ticket.storeId)?.name : undefined;
  const categoryName = ticket.categoryId ? categories?.find(c => c.id === ticket.categoryId)?.name : undefined;
  const categoryLine = [categoryName, ticket.subcategory?.name].filter(Boolean).join(' › ');
  const raisedByName = ticket.userId === currentUser?.id
    ? 'You'
    : ticket.raisedBy ? `${ticket.raisedBy.firstName} ${ticket.raisedBy.lastName ?? ''}`.trim() : 'Someone';

  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [previewGroup, setPreviewGroup] = useState<string[] | undefined>(undefined);
  const openPreview = (url: string, group?: string[]) => {
    setPreviewGroup(group);
    setPreviewImage(url);
  };
  const previewItems = useMemo<LightboxItem[]>(() => {
    if (previewImage && previewGroup?.includes(previewImage)) return previewGroup.map((src) => ({ src, kind: 'image' as const }));
    return ticket.attachments.flatMap((a) => {
      const kind = mediaKindFromMime(a.mimeType);
      return isViewableKind(kind) ? [{ src: `${UPLOADS_BASE}${a.url}`, kind, name: a.originalFilename }] : [];
    });
  }, [ticket.attachments, previewImage, previewGroup]);
  const sheetRef = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(false);
  const [editDirty, setEditDirty] = useState(false);
  const [movingDepartment, setMovingDepartment] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const statusUpdateMut = useAddTicketStatusUpdateMutation(ticket.id);

  const confirm = useConfirm();
  const confirmDiscard = () => confirm({
    title: 'Discard changes?',
    description: 'Your edits to this ticket will be lost.',
    confirmLabel: 'Discard',
    cancelLabel: 'Keep editing',
    variant: 'danger',
  });

  const requestClose = () => {
    if (!(editing && editDirty)) {
      onClose();
      return true;
    }
    return confirmDiscard().then((ok) => {
      if (ok) onClose();
      return ok;
    });
  };

  const startEditing = () => {
    editMut.reset();
    setEditDirty(false);
    setEditing(true);
  };
  const closeEditor = () => {
    setEditing(false);
    setEditDirty(false);
  };
  const cancelEditing = async () => {
    if (editDirty && !(await confirmDiscard())) return;
    closeEditor();
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: 'Delete this ticket?',
      description: `"${ticket.title}" will be removed from every list for everyone working on it. An admin can still see it in the audit history.`,
      confirmLabel: 'Delete ticket',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (!ok) return;
    deleteMut.mutate(ticket.id, { onSuccess: onClose });
  };

  const handleWithdraw = async () => {
    const ok = await confirm({
      title: 'Withdraw this ticket?',
      description: `"${ticket.title}" will be taken off every list. Nobody has started on it yet, so nothing is lost. If you still need it later, raise it again.`,
      confirmLabel: 'Withdraw ticket',
      cancelLabel: 'Keep it',
      variant: 'danger',
    });
    if (!ok) return;
    deleteMut.mutate(ticket.id, { onSuccess: onClose });
  };

  const [quickStatusPick, setQuickStatusPick] = useState<RestrictedStatus | null>(null);
  const [sendingAgain, setSendingAgain] = useState(false);
  const [quickStatusPhotos, setQuickStatusPhotos] = useState<File[]>([]);
  const [quickStatusCaptureMethod, setQuickStatusCaptureMethod] = useState<CaptureMethod>('GALLERY');

  const addQuickStatusPhotos = (files: FileList | null, method: CaptureMethod) => {
    if (!files || !files.length) return;
    setQuickStatusPhotos(prev => [...prev, ...Array.from(files)]);
    setQuickStatusCaptureMethod(method);
  };

  const showVerify = ticket.status === 'PENDING_APPROVAL' && canApproveTicket(approvers, ticket);
  const awaitingHead = !!ticket.awaitingHeadApproval && !ticket.declinedAt;
  const workerCanMove = canChangeStatus
    && !awaitingHead
    && ticket.status !== 'CLOSED'
    && ticket.status !== 'PENDING_APPROVAL'
    && (!ownScope || ticket.assigneeId === currentUser?.id);
  const canMove = !showVerify && !awaitingHead && !ticket.declinedAt && !isAwaitingClaim(ticket) && (isVerifier || workerCanMove);

  const handlePickStatus = (next: TicketStatus) => {
    if ((RESTRICTED_STATUSES as readonly string[]).includes(next)) setQuickStatusPick(next as RestrictedStatus);
    else updateMut.mutate({ id: ticket.id, payload: { status: next } });
  };

  const isDepartmentHead = approvers.some((a) => leadsDepartment(a, ticket.departmentId));
  const canDecline = !ticket.declinedAt
    && !awaitingHead
    && (ticket.status === 'OPEN' || ticket.status === 'IN_PROGRESS' || ticket.status === 'ON_HOLD')
    && (isAdmin || coverLeadership || (isDepartmentHead && ticket.userId !== currentUser?.id));
  const canApproveAssignment = awaitingHead && (isAdmin || coverLeadership || isDepartmentHead);
  const canReopenDeclined = !!ticket.declinedAt && (isAdmin || coverLeadership || isDepartmentHead);
  const canSendAgain = !!ticket.declinedAt && ticket.userId === currentUser?.id;
  const canMoveDepartment = isAdmin && canEdit && !editing && !ticket.declinedAt && MOVABLE_STATUSES.includes(ticket.status);
  const canChangeDue = !ownScope && ticket.status !== 'PENDING_APPROVAL';
  const formOpen = editing && canEdit;
  const finished = ticket.status === 'PENDING_APPROVAL' || ticket.status === 'CLOSED';
  const working = ticket.status === 'IN_PROGRESS' && !ticket.declinedAt && !awaitingHead;
  const handIn = ticketHandInOf(ticket);
  const hold = ticketHoldOf(ticket);
  const otherPhotos = (ticket.attachments ?? []).filter((a) => !handIn || a.statusUpdateId !== handIn.id);
  const waiting = ticketWaitingLine(ticket, { now: useSharedNow(), viewerId: currentUser?.id, claimIsMine: canClaim(currentUser, ticket), departmentName });
  const showLoadingBar = isPending && initialTicket.statusUpdates === undefined;

  return (
    <Sheet open onOpenChange={v => { if (!v) return requestClose(); }}>
      <SheetContent
        showCloseButton={false}
        onInteractOutside={(e) => { if (editing && editDirty) e.preventDefault(); }}
        ref={sheetRef}
        onOpenAutoFocus={(e) => { e.preventDefault(); sheetRef.current?.focus({ preventScroll: true }); }}
        className={DETAIL_SHEET_CLASS}
      >
        {showLoadingBar && (
          <div className="absolute top-0 left-0 right-0 z-50 h-[3px] w-full bg-primary-500/15 overflow-hidden" aria-hidden>
            <div className="h-full bg-primary-500 w-1/2 rounded-r-full animate-[slide_1.5s_ease-in-out_infinite]" />
          </div>
        )}

        <TicketDetailHeader
          ticket={ticket}
          raisedByName={raisedByName}
          onEdit={canEdit && !editing ? startEditing : undefined}
          onShowActivity={() => setActivityOpen(true)}
          onMoveDepartment={canMoveDepartment ? () => setMovingDepartment(true) : undefined}
          onDecline={canDecline ? () => setDeclining(true) : undefined}
          onDelete={role === 'ADMIN' ? () => void handleDelete() : undefined}
          isBusy={deleteMut.isPending}
        />

        <div className={DETAIL_BODY_CLASS}>
          <div className={DETAIL_GRID_CLASS}>
            {formOpen ? (
              <TicketEditForm
                ticket={ticket}
                formId={EDIT_FORM_ID}
                canChangeDue={canChangeDue}
                canChangePriority={!ownScope}
                canAssign={canRoute}
                canCreateLabels={isVerifier}
                people={assigneeOptions}
                onDirtyChange={setEditDirty}
                onSave={(payload) => editMut.mutate({ id: ticket.id, payload }, { onSuccess: closeEditor })}
                onCancel={closeEditor}
              />
            ) : (
              <>
                <div className={DETAIL_MAIN_CLASS}>
                  <div className="flex flex-col gap-1.5">
                    <h2 className={DETAIL_TITLE_CLASS}>{ticket.title}</h2>
                    {ticket.description?.trim() && <TicketDescription description={ticket.description} />}
                  </div>

                  {!finished && !awaitingHead && !ticket.declinedAt && (hold
                    ? <HoldNote since={hold.createdAt} by={hold.changedByUser?.firstName} reason={hold.remark} late={waiting.late} />
                    : <DetailStatusLine {...waiting} />)}

                  {ticket.declinedAt && (
                    <NoticeBanner tone="danger" icon={Ban}>
                      <p className="font-bold">Declined{ticket.decliner ? ` by ${ticket.decliner.firstName}` : ''}</p>
                      {ticket.declineReason && <p className="whitespace-pre-wrap break-words">{ticket.declineReason}</p>}
                    </NoticeBanner>
                  )}
                  {awaitingHead && (
                    <TicketHeadDecision
                      key={ticket.id}
                      ticket={ticket}
                      departmentName={departmentName}
                      canDecide={canApproveAssignment}
                      isDeclining={declineMut.isPending}
                      onDecline={() => setDeclining(true)}
                    />
                  )}
                  {!finished && !ticket.declinedAt && ticket.verificationNote && (
                    <NoticeBanner tone="warning" icon={ShieldX}>
                      <p className="font-bold">Sent back for changes</p>
                      <p className="whitespace-pre-wrap break-words">{ticket.verificationNote}</p>
                    </NoticeBanner>
                  )}
                  {!ticket.declinedAt && <TicketHandIn ticket={ticket} onPreview={openPreview} />}
                  {!ticket.declinedAt && <TicketApprovalTrail ticket={ticket} />}
                  {ticket.status === 'CLOSED' && ticket.verificationNote && (
                    <NoticeBanner tone="success" icon={ShieldCheck}>
                      <p className="font-bold">{ticket.autoClosedAt ? 'Closed automatically' : 'Approved'}</p>
                      <p className="whitespace-pre-wrap break-words">{ticket.verificationNote}</p>
                    </NoticeBanner>
                  )}
                </div>

                <TicketProperties
                  ticket={ticket}
                  raisedByName={raisedByName}
                  departmentName={departmentName}
                  storeName={storeName}
                  categoryLine={categoryLine}
                  onAssign={canRoute && !awaitingHead && !finished ? startEditing : undefined}
                />
              </>
            )}

            <div className={cn(DETAIL_MAIN_CLASS, formOpen && 'max-lg:hidden')}>
              <TicketRemarks
                ticket={ticket}
                inProgress={working}
                isWorking={working && workerCanMove && ticket.assigneeId === currentUser?.id}
                onPreview={openPreview}
              />

              <TicketAttachments
                ticketId={ticket.id}
                attachments={otherPhotos}
                canEdit={canEdit}
                canRemove={canRemovePhoto}
                onPreview={setPreviewImage}
              />

              {((ticket.checklists?.length ?? 0) > 0 || (isAdmin && ticket.status !== 'CLOSED' && !ticket.declinedAt)) && (
                <PhotoReviewContext.Provider value={showVerify ? { kind: 'ticket', ownerId: ticket.id } : null}>
                  <ChecklistPanel ticketId={ticket.id} checklists={ticket.checklists} workerIds={ticket.assignee ? [ticket.assignee.id] : []} />
                </PhotoReviewContext.Provider>
              )}

              <TicketStatusHistory ticket={ticket} departmentName={departmentName} handInId={handIn?.id} onPreview={openPreview} />
              <span className="sm:hidden"><CodeChip code={ticketCode(ticket.id)} noun="ticket" /></span>
            </div>
          </div>
        </div>

        {formOpen ? (
          <div className={cn(DETAIL_FOOTER_CLASS, 'flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end')}>
            {editMut.isError && (
              <p role="alert" className="flex min-w-0 items-start gap-1.5 t-meta font-display font-medium text-danger sm:mr-auto">
                <AlertCircle size={16} className="shrink-0" aria-hidden="true" />
                <span className="min-w-0 break-words">{errorMessage(editMut.error, "Couldn't save the ticket. Try again.")}</span>
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="outline" size="sm" onClick={() => void cancelEditing()} disabled={editMut.isPending} className="font-display">Cancel</Button>
              <Button type="submit" form={EDIT_FORM_ID} size="sm" isLoading={editMut.isPending} className="font-display">Save</Button>
            </div>
          </div>
        ) : (
          <TicketFooter
            ticket={ticket}
            canMove={canMove}
            isVerifier={isVerifier}
            canApprove={showVerify}
            finalApproval={isFinalApproval(currentUser, ticket)}
            isVerifying={verifyMut.isPending}
            onVerify={(payload) => verifyMut.mutate({ id: ticket.id, payload }, { onSuccess: onClose })}
            onMove={handlePickStatus}
            onSendAgain={canSendAgain ? () => setSendingAgain(true) : null}
            onReopen={canReopenDeclined ? () => reopenMut.mutate({ id: ticket.id }) : null}
            onWithdraw={canWithdraw ? () => void handleWithdraw() : null}
            isBusy={updateMut.isPending || statusUpdateMut.isPending || reopenMut.isPending || deleteMut.isPending}
          />
        )}

        <ImageLightbox src={previewImage} items={previewItems} onChange={setPreviewImage} onClose={() => setPreviewImage(null)} />

        <TicketActivitySheet ticketId={ticket.id} open={activityOpen} onOpenChange={setActivityOpen} />

        <DeclineTicketDialog
          open={declining}
          ticketTitle={ticket.title}
          isPending={declineMut.isPending}
          onCancel={() => setDeclining(false)}
          onConfirm={(reason) => declineMut.mutate({ id: ticket.id, reason }, { onSuccess: () => setDeclining(false) })}
        />

        {canMoveDepartment && (
          <RedirectTicketDialog
            open={movingDepartment}
            ticketTitle={ticket.title}
            currentDepartmentId={ticket.departmentId ?? null}
            departments={departments ?? []}
            isPending={updateMut.isPending}
            onCancel={() => setMovingDepartment(false)}
            title="Move to another department"
            description="Pick the right department. Its head claims and assigns it, and the clock restarts there. Total time still counts from when the ticket was raised."
            confirmLabel="Move ticket"
            onConfirm={(departmentId) => updateMut.mutate(
              { id: ticket.id, payload: { departmentId, assigneeId: null } },
              { onSuccess: () => setMovingDepartment(false) },
            )}
          />
        )}

      </SheetContent>

      {sendingAgain && (
        <TicketForm
          onClose={() => setSendingAgain(false)}
          prefill={{
            title: ticket.title,
            description: ticket.description,
            priority: ticket.priority,
            tagIds: (ticket.tags ?? []).map((t) => t.id),
          }}
        />
      )}

      {quickStatusPick && (
        <TicketStatusRemarkDialog
          ticket={ticket}
          toStatus={quickStatusPick}
          isSubmitting={statusUpdateMut.isPending}
          photos={quickStatusPhotos}
          onAddPhotos={addQuickStatusPhotos}
          onRemovePhoto={i => setQuickStatusPhotos(prev => prev.filter((_, idx) => idx !== i))}
          onCancel={() => { setQuickStatusPick(null); setQuickStatusPhotos([]); }}
          onConfirm={(remark) => {
            statusUpdateMut.mutate(
              {
                status: quickStatusPick,
                remark: remark || undefined,
                captureMethod: quickStatusPhotos.length ? quickStatusCaptureMethod : undefined,
                files: quickStatusPhotos,
              },
              { onSuccess: () => { setQuickStatusPick(null); setQuickStatusPhotos([]); } },
            );
          }}
        />
      )}
    </Sheet>
  );
};
