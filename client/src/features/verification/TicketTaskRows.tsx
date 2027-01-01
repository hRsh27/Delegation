import { useAuth } from '../../context/AuthContext';
import { memo, useMemo, useState, type ReactNode } from 'react';
import { TicketForm } from '../tickets/TicketForm';
import { Check, CornerUpLeft, TicketPlus, ShieldCheck, Ticket as TicketIcon, CheckSquare, ChevronDown, AlertTriangle, Paperclip, UserRound, PanelRightOpen, type LucideIcon } from 'lucide-react';
import { Collapse, DepartmentChip, IconChip, PriorityChip, SmoothShow, RollingCount } from '../../components';
import { DecisionButtons, MoreButton } from '../../components/detailActions';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WorkPill, type WorkPillTone } from '../../components/workCard';
import { runsDelegations } from '../tasks/taskPermissions';
import { taskCode } from '../tasks/taskDisplay';
import { ROW_LINK, ROW_META, ROW_SURFACE, ROW_TITLE, WaitingTag } from './rowParts';
import { CorrectionDialog } from './CorrectionDialog';
import { previewCorrectionItems, type CorrectionItem, type SendBackPayload } from './correctionItems';
import { useReviewDraft } from './useReviewDraft';
import type { ChecklistCorrection } from './decisionRequests';
import type { PreviewChecklist } from './checklistSummary';
import { cn } from '@/lib/utils';
import { ReasonSheet } from '../../components/reasonSheet';
import { roughSpan } from '../../lib/duration';
import { useIsPhone } from '../../lib/useMediaQuery';
import { SEND_BACK_REASONS } from '../../lib/sendBackReasons';
import { PhoneAvatar } from '../tasks/phone/PhoneAvatar';
import { PhoneDecision, PhoneListRow } from '../tasks/phone/PhoneListRow';
import { phoneStatusOf } from '../tasks/phone/phoneTaskDisplay';
import { personName, phoneTicketStatus } from '../tickets/phone/phoneTicketDisplay';
import { PhotoThumbs } from './PhotoThumbs';
import { useTaskQuery } from '../tasks/hook';
import { PRIORITY_CONFIG, ticketCode } from '../tickets/ticketDisplay';
import { PRIORITY_MAP } from '../tasks/taskDisplay';
import { ChecklistCompletionPreview } from './ChecklistCompletionPreview';
import { PhotoReviewContext } from '../checklist/instance/photoReviewContext';
import { summarizeChecklists } from './checklistSummary';
import { formatWaiting } from './verificationModel';
import { TicketDetail } from '../tickets/TicketDetail';
import { TaskDetail } from '../tasks/TaskDetail';
import { TaskNewsChip } from '../tasks/TaskNewsChip';
import type { Ticket } from '../../api/ticket';
import type { Task } from '../../api/task';

const SelectCheckbox = ({ checked, onChange, label, className = 'relative' }: { checked: boolean; onChange: () => void; label: string; className?: string }) => (
  <label className={cn(className, 'flex items-center justify-center size-11 sm:size-6 shrink-0 cursor-pointer')} onClick={(e) => e.stopPropagation()}>
    <input type="checkbox" className="peer sr-only" checked={checked} onChange={onChange} aria-label={label} />
    <div
      className={cn(
        'flex items-center justify-center size-5 rounded-md border transition-colors duration-150 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-500/50',
        checked ? 'bg-primary-600 border-primary-600 text-white' : 'bg-surface border-border hover:border-primary-400',
      )}
    >
      <Check size={14} strokeWidth={3} className={cn('transition-all duration-150', checked ? 'opacity-100 scale-100' : 'opacity-0 scale-50')} />
    </div>
  </label>
);

export interface EvidenceFile {
  id: string;
  url: string;
  mimeType: string;
  name: string | null;
}

const HOUR_MS = 3_600_000;

interface WaitingInfo {
  label: string;
  /** The same time in plain words: "1 hour", never "<1 hour". */
  span: string;
  title: string;
  tone: 'normal' | 'slow' | 'late';
}

const waitingInfo = (sinceMs: number, now: number): WaitingInfo => {
  const hours = (now - sinceMs) / HOUR_MS;
  const label = formatWaiting(sinceMs, now);
  const span = roughSpan(now - sinceMs);
  if (hours >= 24) return { label, span, title: `Waiting ${label}, over 24h`, tone: 'late' };
  return { label, span, title: `Waiting ${label}`, tone: hours >= 12 ? 'slow' : 'normal' };
};

const MAX_THUMBS = 4;

const headsStillWaiting = (task: Task): number => (task.departmentApprovals ?? []).filter((a) => a.completion === 'pending').length;

const EvidenceStrip = ({ files }: { files: EvidenceFile[] }) => (files.length === 0 ? null : <PhotoThumbs files={files} label="Attachment" max={MAX_THUMBS} />);

interface QueueRowProps {
  raiseTicketFrom?: string;
  raiseTicketPath?: string;
  icon: LucideIcon;
  title: string;
  waiting: WaitingInfo;
  facts: string;
  chips: ReactNode;
  note: string | null;
  evidence: EvidenceFile[];
  onOpen: () => void;
  onApprove: () => void;
  approveLabel?: string;
  onSendBack: (note: string, correction: ChecklistCorrection) => void;
  rowId: string;
  correctionItems: CorrectionItem[];
  workerNames: string[];
  selection?: { checked: boolean; onToggle: () => void };
  expanded: boolean;
  onToggleExpanded: () => void;
  preview: (flagForCorrection: (itemId: string) => void) => ReactNode;
  summary?: { total: number; done: number; missingPhotos: number };
  onWarm?: () => void;
  compact?: boolean;
  /** Draw it like the Tickets and Delegation list cards (Team approvals) instead of the queue row. */
  card?: { code: string; meta: string; pills: ReactNode; phoneAvatar: ReactNode; doneBy?: string };
}

const WAIT_PILL: Record<WaitingInfo['tone'], WorkPillTone> = { normal: 'neutral', slow: 'warning', late: 'urgent' };

const QueueRow = ({ raiseTicketFrom, raiseTicketPath, icon: Icon, title, waiting, facts, chips, note, evidence, onOpen, onApprove, approveLabel = 'Approve', onSendBack, rowId, correctionItems, workerNames, selection, expanded, onToggleExpanded, preview, summary, onWarm, compact = false, card }: QueueRowProps) => {
  const [raising, setRaising] = useState(false);
  const isPhone = useIsPhone();
  const draft = useReviewDraft(rowId);

  const flagForCorrection = (itemId: string) => {
    onWarm?.();
    draft.startPickFor(rowId, itemId);
  };

  const startCorrection = () => {
    onWarm?.();
    draft.setSending(true);
  };

  const sendCorrection = ({ itemIds, note: text, photoOnlyItemIds = [] }: SendBackPayload) => {
    onSendBack(text.trim(), { correctionItemIds: itemIds.filter((id) => !photoOnlyItemIds.includes(id)), photoOnlyItemIds });
    draft.reset();
  };

  const complete = summary && summary.total > 0 && summary.done === summary.total && summary.missingPhotos === 0;
  const attentionNeeded = summary && summary.total > 0 && (summary.done < summary.total || summary.missingPhotos > 0);

  /** Known only from the summary: without one the button stays, since there may be a checklist. */
  const hasChecklist = summary?.total !== 0;

  const correctionDialog = (
    <CorrectionDialog
      items={correctionItems}
      assigneeNames={workerNames}
      draft={draft}
      onSend={sendCorrection}
      allowFixBy={false}
      wholeLabel="It goes back as a whole, nothing is reopened."
    />
  );

  const raiseTicket = raiseTicketFrom && (
    <TicketForm
      onClose={() => setRaising(false)}
      prefill={{ title: `Follow up: ${raiseTicketFrom}`.slice(0, 190), description: `Raised from the verification queue about "${raiseTicketFrom}".${raiseTicketPath ? ` Original: ${window.location.origin}${raiseTicketPath}` : ''}` }}
    />
  );

  if (card && isPhone) {
    return (
      <>
        <PhoneListRow
          id={rowId}
          title={title}
          avatar={card.phoneAvatar}
          onOpen={onOpen}
          buttons={<PhoneDecision title={title} backLabel="Send back" onBack={startCorrection} onApprove={onApprove} />}
        >
          <span className="break-words">
            {card.doneBy && `${card.doneBy} · `}<span className={cn('tabular-nums', waiting.tone === 'late' && 'font-semibold text-alert dark:text-danger')}>Finished {waiting.span} ago</span>
          </span>
        </PhoneListRow>
        {hasChecklist || !draft.sending ? correctionDialog : (
          <ReasonSheet
            title="What needs fixing?"
            description="The person working on it sees this."
            reasons={SEND_BACK_REASONS}
            placeholder="For example: the photo of the fixed counter is missing."
            confirmLabel="Send back"
            onCancel={() => draft.setSending(false)}
            onConfirm={(note) => sendCorrection({ itemIds: [], note })}
          />
        )}
      </>
    );
  }

  if (card) {
    return (
      <article
        onPointerEnter={onWarm}
        onFocus={onWarm}
        className={cn(
          'relative flex flex-col gap-3 rounded-2xl border bg-surface p-4 transition-colors duration-200 ease-out',
          selection?.checked ? 'border-primary-500/60' : 'border-border/60 pointer-fine:hover:border-primary-500/40',
        )}
      >
        {selection && <SelectCheckbox className="absolute left-1.5 top-1.5 z-10 sm:left-4 sm:top-4" checked={selection.checked} onChange={selection.onToggle} label={`Select ${title}`} />}
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-col gap-2 rounded-lg text-left outline-none cursor-pointer focus-visible:ring-2 focus-visible:ring-primary-500/40 [-webkit-tap-highlight-color:transparent]"
        >
          <span className={cn('flex min-w-0 items-center gap-2', selection && 'pl-7')}>
            <span className={WORK_CODE_CLASS}>{card.code}</span>
            <span className="ml-auto flex shrink-0" title={waiting.title}>
              <WorkPill label={`Done ${waiting.label} ago`} tone={WAIT_PILL[waiting.tone]} />
            </span>
          </span>
          <span className={WORK_CARD_TITLE_CLASS}>{title}</span>
          {card.meta && <span className={WORK_META_CLASS} title={card.meta}>{card.meta}</span>}
        </button>

        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {card.pills}
          {summary && summary.total > 0 && (
            <WorkPill
              label={`Checklist ${summary.done}/${summary.total}${summary.missingPhotos > 0 ? `, ${summary.missingPhotos} photo${summary.missingPhotos === 1 ? '' : 's'} missing` : ''}`}
              tone={complete ? 'success' : attentionNeeded ? 'danger' : 'muted'}
            />
          )}
          {evidence.length > 0 && <WorkPill label={`${evidence.length} ${evidence.length === 1 ? 'file' : 'files'}`} tone="muted" />}
        </div>

        {note && (
          <p className="text-sm font-display text-text-secondary leading-relaxed whitespace-pre-wrap break-words line-clamp-3 border-l-2 border-border pl-3">{note}</p>
        )}
        <EvidenceStrip files={evidence} />

        {hasChecklist && (
          <button type="button" aria-expanded={expanded} onClick={onToggleExpanded} className={ROW_LINK}>
            <ChevronDown size={16} aria-hidden className={cn('transition-transform duration-150', expanded && 'rotate-180')} />
            {expanded ? 'Hide checklist' : 'Check the checklist'}
          </button>
        )}
        <SmoothShow show={expanded} className="-mt-3">
          <div className="pt-3"><div className="border-t border-border/50 pt-3">{preview(flagForCorrection)}</div></div>
        </SmoothShow>

        <div role="group" aria-label={`Actions for ${title}`} className="mt-auto flex items-center gap-2 border-t border-border/50 pt-3">
          <MoreButton
            title={title}
            items={[
              { label: 'Open details', icon: PanelRightOpen, onClick: onOpen },
              ...(raiseTicketFrom ? [{ label: 'Raise a ticket about it', icon: TicketPlus, onClick: () => setRaising(true) }] : []),
            ]}
          />
          <DecisionButtons className="flex-1" onSendBack={startCorrection} onApprove={onApprove} approveLabel={approveLabel.startsWith('Approve now') ? 'Approve now' : 'Approve'} approveHint={approveLabel} />
        </div>

        {raising && raiseTicket}
        {correctionDialog}
      </article>
    );
  }

  if (compact) {
    return (
      <div
        onPointerEnter={onWarm}
        onFocus={onWarm}
        className={cn('flex items-center gap-2 rounded-xl border bg-surface py-2 pl-3 pr-2 transition-colors duration-150', selection?.checked ? 'border-border-hover' : 'border-border/60 hover:border-border-hover')}
      >
        {selection && <SelectCheckbox checked={selection.checked} onChange={selection.onToggle} label={`Select ${title}`} />}
        <button
          type="button"
          onClick={onOpen}
          className="flex min-w-0 flex-1 flex-col gap-0.5 text-left cursor-pointer outline-none rounded-md focus-visible:ring-2 focus-visible:ring-primary-500/40"
        >
          <span className="flex min-w-0 items-center gap-2">
            <Icon size={14} aria-hidden className="shrink-0 text-text-light" />
            <span className="t-card font-display font-semibold text-text leading-snug truncate text-nowrap!" title={title}>{title}</span>
          </span>
          <span className="flex min-w-0 items-center gap-2 t-meta font-display text-text-muted">
            <span className="min-w-0 truncate" title={facts}>{facts}</span>
            <WaitingTag label={waiting.label} title={waiting.title} tone={waiting.tone} />
          </span>
        </button>
        <span role="group" aria-label={`Actions for ${title}`} className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            title="Send back"
            aria-label={`Send back ${title}`}
            onClick={startCorrection}
            className="flex size-9 pointer-coarse:size-11 items-center justify-center rounded-lg text-danger outline-none transition-colors duration-150 cursor-pointer hover:bg-danger/10 focus-visible:ring-2 focus-visible:ring-danger/40"
          >
            <CornerUpLeft size={16} aria-hidden />
          </button>
          <button
            type="button"
            title={approveLabel}
            aria-label={`${approveLabel}: ${title}`}
            onClick={onApprove}
            className="flex size-9 pointer-coarse:size-11 items-center justify-center rounded-lg bg-success-strong text-white outline-none transition-colors duration-150 cursor-pointer hover:bg-success-strong/90 focus-visible:ring-2 focus-visible:ring-success/40"
          >
            <Check size={16} aria-hidden />
          </button>
        </span>
        {correctionDialog}
      </div>
    );
  }

  return (
    <div
      onPointerEnter={onWarm}
      onFocus={onWarm}
      className={cn(ROW_SURFACE, selection?.checked ? 'border-border-hover' : 'border-border/60 hover:border-border-hover')}
    >
      <div className="flex items-start gap-2">
        {selection && <SelectCheckbox checked={selection.checked} onChange={selection.onToggle} label={`Select ${title}`} />}

        <button
          type="button"
          onClick={onOpen}
          className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer outline-none rounded-md focus-visible:ring-2 focus-visible:ring-primary-500/40"
        >
          <Icon size={14} aria-hidden className="mt-0.5 shrink-0 text-text-light" />
          <span className="flex flex-col gap-1 min-w-0 flex-1">
            <span className="flex items-start justify-between gap-3">
              <span className={cn(ROW_TITLE, 'font-semibold')}>{title}</span>
              <WaitingTag label={waiting.label} title={waiting.title} tone={waiting.tone} />
            </span>
            <span className={ROW_META}>
              <span className="inline-flex items-start gap-1 min-w-0">
                <UserRound size={12} aria-hidden className="mt-0.5 shrink-0" />
                <span className="min-w-0 line-clamp-2">{facts}</span>
              </span>
            </span>
          </span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {chips}
        {evidence.length > 0 && (
          <IconChip icon={Paperclip} tone="bg-solid-muted" label={`${evidence.length} ${evidence.length === 1 ? 'file' : 'files'}`} />
        )}
        {summary && summary.total > 0 && (
          <span className={cn(
            'inline-flex items-center gap-1 shrink-0 t-meta font-display font-bold px-1.5 py-0.5 rounded',
            complete ? 'bg-success/10 text-success' : attentionNeeded ? 'bg-alert text-white' : 'bg-border/40 text-text-muted',
          )}>
            {attentionNeeded && <AlertTriangle size={12} strokeWidth={2.5} aria-hidden />}
            <RollingCount value={summary.done} />/{summary.total} done
            {summary.missingPhotos > 0 && `, ${summary.missingPhotos} photo${summary.missingPhotos === 1 ? '' : 's'} missing`}
          </span>
        )}
      </div>

      {(note || evidence.length > 0) && (
        <div className="flex flex-col gap-2">
          {note && (
            <p className="text-sm font-display text-text-secondary leading-relaxed whitespace-pre-wrap break-words line-clamp-3 border-l-2 border-border pl-3">{note}</p>
          )}
          <EvidenceStrip files={evidence} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button type="button" aria-expanded={expanded} onClick={onToggleExpanded} className={ROW_LINK}>
          <ChevronDown size={16} aria-hidden className={cn('transition-transform duration-150', expanded && 'rotate-180')} />
          {expanded ? 'Hide checklist' : 'Show checklist'}
        </button>
        {raiseTicketFrom && (
          <button type="button" onClick={() => setRaising(true)} className={ROW_LINK}>
            <TicketPlus size={14} aria-hidden />
            Raise ticket
          </button>
        )}
      </div>

      <Collapse lazy open={expanded} className="-mt-2.5">
        <div className="pt-2.5"><div className="border-t border-border/50 pt-3">{preview(flagForCorrection)}</div></div>
      </Collapse>

      <div role="group" aria-label={`Actions for ${title}`}>
        <DecisionButtons onSendBack={startCorrection} onApprove={onApprove} approveLabel={approveLabel} />
      </div>

      {raising && raiseTicket}

      {correctionDialog}
    </div>
  );
};

const flatItems = (checklists: PreviewChecklist[] | undefined) => (checklists ?? []).flatMap((c) => c.items);

interface SelectableProps {
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
  compact?: boolean;
}

interface CardProps {
  /** Renders the work-card look instead of the compact row. */
  asCard?: boolean;
  /** Show the "Head approves first" pill. Off where the head is the reviewer. */
  showHeadStage?: boolean;
}

interface DecisionProps {
  now: number;
  departmentName: string | null;
  raisedByName: string | null;
  onApprove: (id: string, title: string) => void;
  onSendBack: (id: string, title: string, note: string, correction?: ChecklistCorrection) => void;
}

/** The approval-stage pill on a card. "Head approves first" is left off where the head is the one looking. */
const StagePill = ({ label, showHeadStage }: { label: string | null; showHeadStage: boolean }) => {
  const headFirst = !!label?.endsWith(' first');
  if (!label || (headFirst && !showHeadStage)) return null;
  return <WorkPill label={label} tone={headFirst ? 'warning' : 'review'} />;
};

const asEvidence = (list: { id: string; url: string; mimeType: string; originalFilename: string | null }[]): EvidenceFile[] =>
  list.map((a) => ({ id: a.id, url: a.url, mimeType: a.mimeType, name: a.originalFilename }));

export const TicketRow = memo(function TicketRow({ ticket, now, departmentName, raisedByName, onApprove, onSendBack, selected = false, onToggleSelect, compact = false, asCard = false, showHeadStage = true }: { ticket: Ticket } & DecisionProps & SelectableProps & CardProps) {
  const runsEverything = runsDelegations(useAuth().user);
  const [expanded, setExpanded] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const ticketCorrections = useMemo(() => previewCorrectionItems(flatItems(ticket.checklists)), [ticket.checklists]);

  const handIns = ticket.statusUpdates.filter((u) => u.toStatus === 'PENDING_APPROVAL');
  const latest = handIns.length ? handIns.reduce((a, b) => (new Date(b.createdAt) > new Date(a.createdAt) ? b : a)) : null;
  const since = new Date(latest?.createdAt ?? ticket.updatedAt).getTime();
  const waiting = waitingInfo(since, now);
  const files = asEvidence([...(latest?.photos ?? []), ...ticket.attachments.filter((a) => !(latest?.photos ?? []).some((p) => p.id === a.id))]);
  const stageLabel = ticket.departmentId ? (ticket.approvalStage === 'HOD' ? 'Head approves first' : ticket.hodApprovedAt ? 'Head approved, final check' : 'Final approval') : null;
  const card = !asCard ? undefined : {
    code: ticketCode(ticket.id),
    phoneAvatar: <PhoneAvatar name={personName(ticket.assignee)} status={phoneTicketStatus(ticket)} />,
    doneBy: personName(ticket.assignee),
    meta: [raisedByName ? `Sent by ${raisedByName}` : null, ticket.assignee ? `Handled by ${ticket.assignee.firstName}` : 'Nobody on it yet', departmentName].filter(Boolean).join(' • '),
    pills: (
      <>
        <PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} />
        <StagePill label={stageLabel} showHeadStage={showHeadStage} />
      </>
    ),
  };

  return (
    <>
      <QueueRow
        card={card}
        icon={TicketIcon}
        raiseTicketFrom={ticket.title}
        raiseTicketPath={`/tickets?open=${ticket.id}`}
        title={ticket.title}
        waiting={waiting}
        facts={[raisedByName ? `Sent by ${raisedByName}` : null, ticket.assignee ? `handled by ${ticket.assignee.firstName}` : 'nobody working on it yet'].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase())}
        chips={
          <>
            <PriorityChip meta={PRIORITY_CONFIG[ticket.priority]} />
            {departmentName && <DepartmentChip name={departmentName} />}
            {ticket.departmentId && <IconChip icon={ShieldCheck} tone={ticket.approvalStage === 'HOD' ? 'bg-status-verify' : 'bg-primary-600'} label={ticket.approvalStage === 'HOD' ? 'Head approves first' : ticket.hodApprovedAt ? 'Head approved, final check' : 'Final approval'} />}
          </>
        }
        note={latest?.remark?.trim() || null}
        evidence={files}
        selection={onToggleSelect ? { checked: selected, onToggle: () => onToggleSelect(ticket.id) } : undefined}
        expanded={expanded}
        onToggleExpanded={() => setExpanded((v) => !v)}
        summary={summarizeChecklists(ticket.checklists)}
        preview={(flag) => (
          <PhotoReviewContext.Provider value={{ kind: 'ticket', ownerId: ticket.id }}>
            <ChecklistCompletionPreview checklists={ticket.checklists} isLoading={false} onFlagItem={(item) => flag(item.id)} />
          </PhotoReviewContext.Provider>
        )}
        onOpen={() => setShowDetail(true)}
        onApprove={() => onApprove(ticket.id, ticket.title)}
        approveLabel={ticket.approvalStage === 'HOD' && ticket.departmentId ? (runsEverything ? 'Approve now' : 'Approve, send to PC') : 'Approve'}
        onSendBack={(text, correction) => onSendBack(ticket.id, ticket.title, text, correction)}
        rowId={ticket.id}
        correctionItems={ticketCorrections}
        workerNames={ticket.assignee ? [ticket.assignee.firstName] : []}
        compact={compact}
      />
      {showDetail && <TicketDetail ticket={ticket} onClose={() => setShowDetail(false)} />}
    </>
  );
});

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export const TaskRow = memo(function TaskRow({ task, now, departmentName, raisedByName, onApprove, onSendBack, selected = false, onToggleSelect, compact = false, asCard = false, showHeadStage = true }: { task: Task } & DecisionProps & SelectableProps & CardProps) {
  const runsEverything = runsDelegations(useAuth().user);
  const [expanded, setExpanded] = useState(false);
  const [warmed, setWarmed] = useState(false);
  const { data: fullTask, isPending: isDetailPending } = useTaskQuery(task.id, expanded || warmed);
  const [showDetail, setShowDetail] = useState(false);

  const source = fullTask ?? task;
  const taskCorrections = useMemo(() => previewCorrectionItems(flatItems(fullTask?.checklists)), [fullTask?.checklists]);
  const handIns = (fullTask?.statusUpdates ?? []).filter((u) => u.toStatus === 'pending_approval');
  const latest = handIns.length ? handIns.reduce((a, b) => (new Date(b.createdAt) > new Date(a.createdAt) ? b : a)) : null;
  const since = new Date(task.submittedAt ?? latest?.createdAt ?? task.updatedAt).getTime();
  const waiting = waitingInfo(since, now);
  const stageLabel = task.departmentId
    ? task.approvalStage === 'HOD' ? (headsStillWaiting(task) > 1 ? `${headsStillWaiting(task)} heads approve first` : 'Head approves first') : task.hodApprovedAt ? 'Head approved, final check' : 'Final approval'
    : null;
  const card = !asCard ? undefined : {
    code: taskCode(task.id),
    phoneAvatar: <PhoneAvatar name={personName(task.assigneePerson)} status={phoneStatusOf(task)} />,
    doneBy: personName(task.assigneePerson),
    meta: [task.assigneePerson ? `Done by ${task.assigneePerson.firstName}` : null, departmentName, task.dueDate ? `Due ${shortDate(task.dueDate)}` : null].filter(Boolean).join(' • '),
    pills: (
      <>
        <TaskNewsChip task={task} />
        <PriorityChip meta={PRIORITY_MAP[task.priority]} />
        <StagePill label={stageLabel} showHeadStage={showHeadStage} />
      </>
    ),
  };

  return (
    <>
      <QueueRow
        card={card}
        icon={CheckSquare}
        raiseTicketFrom={task.title}
        raiseTicketPath={`/tasks?open=${task.id}`}
        title={task.title}
        waiting={waiting}
        facts={[raisedByName ? `Sent by ${raisedByName}` : null, task.dueDate ? `due ${new Date(task.dueDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}` : 'no due date'].filter(Boolean).join(', ').replace(/^./, (c) => c.toUpperCase())}
        chips={
          <>
            <TaskNewsChip task={task} />
            <PriorityChip meta={PRIORITY_MAP[task.priority]} />
            {departmentName && <DepartmentChip name={departmentName} />}
            {task.departmentId && <IconChip icon={ShieldCheck} tone={task.approvalStage === 'HOD' ? 'bg-status-verify' : 'bg-primary-600'} label={task.approvalStage === 'HOD' ? (headsStillWaiting(task) > 1 ? `${headsStillWaiting(task)} heads approve first` : 'Head approves first') : task.hodApprovedAt ? 'Head approved, final check' : 'Final approval'} />}
          </>
        }
        note={latest?.remark?.trim() || null}
        evidence={asEvidence(source.attachments ?? [])}
        selection={onToggleSelect ? { checked: selected, onToggle: () => onToggleSelect(task.id) } : undefined}
        expanded={expanded}
        onToggleExpanded={() => setExpanded((v) => !v)}
        onWarm={() => setWarmed(true)}
        summary={expanded && fullTask ? summarizeChecklists(fullTask.checklists) : task.checklistSummary}
        preview={(flag) => (
          <PhotoReviewContext.Provider value={{ kind: 'task', ownerId: task.id }}>
            <ChecklistCompletionPreview checklists={fullTask?.checklists} isLoading={isDetailPending} onFlagItem={(item) => flag(item.id)} />
          </PhotoReviewContext.Provider>
        )}
        onOpen={() => setShowDetail(true)}
        onApprove={() => onApprove(task.id, task.title)}
        approveLabel={task.approvalStage === 'HOD' && task.departmentId ? (runsEverything ? 'Approve now (skips the head)' : headsStillWaiting(task) > 1 ? 'Approve for my department' : 'Approve, send to PC') : 'Approve'}
        onSendBack={(text, correction) => onSendBack(task.id, task.title, text, correction)}
        rowId={task.id}
        correctionItems={taskCorrections}
        workerNames={[]}
        compact={compact}
      />
      {showDetail && <TaskDetail task={fullTask ?? task} onClose={() => setShowDetail(false)} />}
    </>
  );
});
