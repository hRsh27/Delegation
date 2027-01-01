import { useMemo, useRef, useState } from 'react';
import { AlertCircle, Ban, Check, ShieldCheck, ShieldX } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { useConfirm } from '@/components/confirmDialog';
import { UPLOADS_BASE } from '../../lib/uploadsBase';
import { Button, ImageLightbox, NoticeBanner } from '../../components';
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
import { useIsPhone } from '../../lib/useMediaQuery';
import { useSharedNow } from '../../lib/useSharedNow';
import { useApprovers } from '../checklist/useApprovalCover';
import { PhotoReviewContext } from '../checklist/instance/photoReviewContext';
import { useCategoriesQuery } from '../settings/hook';
import {
  useAddTicketStatusUpdateMutation,
  useApproveAssignmentMutation,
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
import { flushMove, useHeldStatuses, withHeldStatus } from '../tasks/heldMoves';
import { PhoneFormHeader } from '../tasks/phone/form/PhoneFormHeader';
import { PhonePage } from '../tasks/phone/PhonePage';
import { PHONE_PAGE_TINT } from '../tasks/phone/phoneTaskDisplay';
import { NewChecklistForm } from './NewChecklistForm';
import { PhoneTicketEdit } from './phone/form/PhoneTicketEdit';
import { PhoneApproveTicket } from './phone/PhoneApproveTicket';
import { PhoneTicketBody } from './phone/PhoneTicketBody';
import { PhoneTicketFooter } from './phone/PhoneTicketFooter';
import { openChecklistItems, personName } from './phone/phoneTicketDisplay';
import { useTicketQuickMove } from './phone/useTicketQuickMove';
import { useStagedPhotos } from './useStagedPhotos';
import { TicketForm } from './TicketForm';
import { canChangeTicket, canWithdrawTicket } from './ticketPermissions';
import { TicketStatusRemarkDialog } from './TicketStatusRemarkDialog';
import { OWN_SCOPE_ROLES, type Role } from '../../api/auth';
import { RESTRICTED_STATUSES, type RestrictedStatus, type Ticket, type TicketAttachment, type TicketStatus } from '../../api/ticket';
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
  const isPhone = useIsPhone();
  const ticket = withHeldStatus(fresh ?? initialTicket, useHeldStatuses());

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
  const quickMove = useTicketQuickMove();
  const autosaveMut = useUpdateTicketMutation({ silent: true });
  const approveNewMut = useApproveAssignmentMutation();
  const [approvingNew, setApprovingNew] = useState(false);
  const [addingChecklist, setAddingChecklist] = useState(false);
  const [typing, setTyping] = useState(false);
  const { data: everyone } = useAssignableUsersQuery(undefined, undefined, undefined, isPhone);
  const nameOf = (id: string) => personName(everyone?.find((u) => u.id === id));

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
    plain: isPhone,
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
      description: isPhone
        ? 'It leaves every list for everyone working on it. An admin can still see it in the audit history.'
        : `"${ticket.title}" will be removed from every list for everyone working on it. An admin can still see it in the audit history.`,
      confirmLabel: isPhone ? 'Delete' : 'Delete ticket',
      cancelLabel: 'Keep it',
      variant: 'danger',
      plain: isPhone,
    });
    if (!ok) return;
    deleteMut.mutate(ticket.id, { onSuccess: onClose });
  };

  const handleWithdraw = async () => {
    const ok = await confirm({
      title: 'Withdraw this ticket?',
      description: isPhone
        ? 'It leaves every list. Nobody has started on it yet, so nothing is lost.'
        : `"${ticket.title}" will be taken off every list. Nobody has started on it yet, so nothing is lost. If you still need it later, raise it again.`,
      confirmLabel: isPhone ? 'Withdraw' : 'Withdraw ticket',
      cancelLabel: 'Keep it',
      variant: 'danger',
      plain: isPhone,
    });
    if (!ok) return;
    deleteMut.mutate(ticket.id, { onSuccess: onClose });
  };

  const [quickStatusPick, setQuickStatusPick] = useState<RestrictedStatus | null>(null);
  const [sendingAgain, setSendingAgain] = useState(false);
  const { photos: quickStatusPhotos, payload: photoPayload, onAddPhotos, onRemovePhoto, clear: clearPhotos } = useStagedPhotos();
  const closeStatusPick = () => { setQuickStatusPick(null); clearPhotos(); };

  const showVerify = ticket.status === 'PENDING_APPROVAL' && canApproveTicket(approvers, ticket);
  const awaitingHead = !!ticket.awaitingHeadApproval && !ticket.declinedAt;
  const workerCanMove = canChangeStatus
    && !awaitingHead
    && ticket.status !== 'CLOSED'
    && ticket.status !== 'PENDING_APPROVAL'
    && (!ownScope || ticket.assigneeId === currentUser?.id);
  const canMove = !showVerify && !awaitingHead && !ticket.declinedAt && !isAwaitingClaim(ticket) && (isVerifier || workerCanMove);

  const handlePickStatus = (next: TicketStatus) => {
    if (isPhone) {
      if (next === 'IN_PROGRESS' && (ticket.status === 'OPEN' || ticket.status === 'ON_HOLD')) { quickMove(ticket); return; }
      const open = next === 'PENDING_APPROVAL' ? openChecklistItems(ticket).length : 0;
      if (open > 0) {
        toast.error(open === 1 ? 'Tick the last checklist item first, or add a remark why not' : `Tick ${open} checklist items first, or add a remark why not`);
        return;
      }
      // The next step settles the last one, so its Undo does not stay over the popup.
      void flushMove(ticket.id);
    }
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
  const headClaimedByOther = !!ticket.headClaimedBy && ticket.headClaimedBy !== currentUser?.id;
  const needsMyDecision = canApproveAssignment && (!headClaimedByOther || isAdmin);
  const canAddChecklist = isAdmin && ticket.status !== 'CLOSED' && !ticket.declinedAt;
  const formOpen = editing && canEdit;
  const phoneEditing = isPhone && formOpen;
  const finished = ticket.status === 'PENDING_APPROVAL' || ticket.status === 'CLOSED';
  const working = ticket.status === 'IN_PROGRESS' && !ticket.declinedAt && !awaitingHead;
  const isWorking = working && workerCanMove && ticket.assigneeId === currentUser?.id;
  const handIn = ticketHandInOf(ticket);
  const hold = ticketHoldOf(ticket);
  const otherPhotos = (ticket.attachments ?? []).filter((a) => !handIn || a.statusUpdateId !== handIn.id);
  const waiting = ticketWaitingLine(ticket, { now: useSharedNow(), viewerId: currentUser?.id, claimIsMine: canClaim(currentUser, ticket), departmentName });
  const photoList = (
    <TicketAttachments
      ticketId={ticket.id}
      attachments={otherPhotos}
      canEdit={canEdit}
      canRemove={canRemovePhoto}
      onPreview={setPreviewImage}
    />
  );
  /** Back from the phone's edit page is the ticket itself. */
  const leave = () => {
    if (!phoneEditing) return requestClose();
    void cancelEditing();
    return false;
  };
  const showLoadingBar = isPending && initialTicket.statusUpdates === undefined;

  return (
    <Sheet open onOpenChange={v => { if (!v) return leave(); }}>
      <SheetContent
        showCloseButton={false}
        data-full-page
        onInteractOutside={(e) => { if (editing && editDirty) e.preventDefault(); }}
        ref={sheetRef}
        onOpenAutoFocus={(e) => { e.preventDefault(); sheetRef.current?.focus({ preventScroll: true }); }}
        className={cn(DETAIL_SHEET_CLASS, 'max-sm:border-l-0')}
      >
        {showLoadingBar && (
          <div className="absolute top-0 left-0 right-0 z-50 h-[3px] w-full bg-primary-500/15 overflow-hidden" aria-hidden>
            <div className="h-full bg-primary-500 w-1/2 rounded-r-full animate-[slide_1.5s_ease-in-out_infinite]" />
          </div>
        )}

        {phoneEditing ? (
          <PhoneFormHeader title="Edit ticket" description={ticket.title} leave="back" onLeave={() => void leave()} typing={typing}>
            {(autosaveMut.isPending || autosaveMut.isSuccess) && (
              <span role="status" className="flex items-center gap-1.5 px-2.5 t-meta text-text-muted">
                {!autosaveMut.isPending && <Check className="size-3.5 text-success" aria-hidden="true" />}
                {autosaveMut.isPending ? 'Saving…' : 'Saved'}
              </span>
            )}
          </PhoneFormHeader>
        ) : (
        <TicketDetailHeader
          ticket={ticket}
          raisedByName={raisedByName}
          onEdit={canEdit && !editing ? startEditing : undefined}
          onShowActivity={() => setActivityOpen(true)}
          onAddChecklist={canAddChecklist ? () => setAddingChecklist(true) : undefined}
          onMoveDepartment={canMoveDepartment ? () => setMovingDepartment(true) : undefined}
          onDecline={canDecline ? () => setDeclining(true) : undefined}
          onDelete={role === 'ADMIN' ? () => void handleDelete() : undefined}
          isBusy={deleteMut.isPending}
        />
        )}

        {isPhone ? (
          <div
            className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', PHONE_PAGE_TINT)}
            onFocus={(e) => setTyping(formOpen && e.target instanceof HTMLTextAreaElement)}
            onBlur={() => setTyping(false)}
          >
            {formOpen ? (
              <PhoneTicketEdit
                ticket={ticket}
                canChangeDue={canChangeDue}
                canChangePriority={!ownScope}
                canAssign={canRoute}
                canCreateLabels={isVerifier}
                people={assigneeOptions}
                nameOf={nameOf}
                onDirtyChange={setEditDirty}
                onSave={(payload) => autosaveMut.mutateAsync({ id: ticket.id, payload })}
              />
            ) : (
              <PhotoReviewContext.Provider value={showVerify ? { kind: 'ticket', ownerId: ticket.id } : null}>
                <PhoneTicketBody
                  ticket={ticket}
                  userId={currentUser?.id}
                  isVerifier={isVerifier}
                  needsMyDecision={needsMyDecision}
                  isWorking={isWorking}
                  teamName={departmentName}
                  storeName={storeName}
                  categoryLine={categoryLine.replace(' › ', ', ')}
                  nameOf={nameOf}
                  onMove={canMove && ticket.status !== 'CLOSED' ? handlePickStatus : undefined}
                  onPreview={openPreview}
                  photos={(otherPhotos.length > 0 || canEdit) && photoList}
                />
              </PhotoReviewContext.Provider>
            )}
          </div>
        ) : (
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
                isWorking={isWorking}
                onPreview={openPreview}
              />

              {photoList}

              {((ticket.checklists?.length ?? 0) > 0 || canAddChecklist) && (
                <PhotoReviewContext.Provider value={showVerify ? { kind: 'ticket', ownerId: ticket.id } : null}>
                  <ChecklistPanel ticketId={ticket.id} checklists={ticket.checklists} workerIds={ticket.assignee ? [ticket.assignee.id] : []} />
                </PhotoReviewContext.Provider>
              )}

              <TicketStatusHistory ticket={ticket} departmentName={departmentName} handInId={handIn?.id} onPreview={openPreview} />
            </div>
          </div>
        </div>

        )}

        {isPhone && !formOpen && (
          <PhoneTicketFooter
            ticket={ticket}
            canMove={canMove}
            isVerifier={isVerifier}
            needsMyDecision={needsMyDecision}
            canApprove={showVerify}
            finalApproval={isFinalApproval(currentUser, ticket)}
            isVerifying={verifyMut.isPending}
            onVerify={(payload) => verifyMut.mutate({ id: ticket.id, payload }, { onSuccess: onClose })}
            onMove={handlePickStatus}
            onApproveNew={() => setApprovingNew(true)}
            onDecline={() => setDeclining(true)}
            onSendAgain={canSendAgain ? () => setSendingAgain(true) : null}
            onReopen={canReopenDeclined ? () => reopenMut.mutate({ id: ticket.id }) : null}
            onWithdraw={canWithdraw ? () => void handleWithdraw() : null}
            isBusy={updateMut.isPending || statusUpdateMut.isPending || reopenMut.isPending || deleteMut.isPending}
          />
        )}
        {!isPhone && (formOpen ? (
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
        ))}

        <ImageLightbox src={previewImage} items={previewItems} onChange={setPreviewImage} onClose={() => setPreviewImage(null)} />

        {approvingNew && needsMyDecision && (
          <PhoneApproveTicket
            ticket={ticket}
            assignedToMe={ticket.assigneeId === currentUser?.id}
            isPending={approveNewMut.isPending}
            onCancel={() => setApprovingNew(false)}
            onConfirm={(choice) => approveNewMut.mutate({ id: ticket.id, ...choice }, { onSuccess: () => setApprovingNew(false) })}
          />
        )}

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
            phone={{ title: ticket.departmentId ? 'Move to another team' : 'Choose a team', description: 'Its head assigns it, and the clock restarts there.', verb: 'Move to' }}
            onConfirm={(departmentId) => updateMut.mutate(
              { id: ticket.id, payload: { departmentId, assigneeId: null } },
              { onSuccess: () => setMovingDepartment(false) },
            )}
          />
        )}

      </SheetContent>

      {addingChecklist && (
        <PhonePage title="New checklist" description="Add steps to this ticket" leave="back" onLeave={() => setAddingChecklist(false)}>
          <NewChecklistForm ticketId={ticket.id} onClose={() => setAddingChecklist(false)} />
        </PhonePage>
      )}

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
          onAddPhotos={onAddPhotos}
          onRemovePhoto={onRemovePhoto}
          onCancel={closeStatusPick}
          onConfirm={(remark) => {
            statusUpdateMut.mutate(
              {
                status: quickStatusPick,
                remark: remark || undefined,
                ...photoPayload,
              },
              { onSuccess: closeStatusPick },
            );
          }}
        />
      )}
    </Sheet>
  );
};
