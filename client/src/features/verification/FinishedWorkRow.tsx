import { memo, useMemo, useState, type ComponentProps } from 'react';
import { ChevronDown, PanelRightOpen, TicketPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Task } from '../../api/task';
import type { Ticket } from '../../api/ticket';
import { PriorityChip, SmoothShow } from '../../components';
import { DecisionButtons, MoreButton } from '../../components/detailActions';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WorkPill, type WorkPillTone } from '../../components/workCard';
import { useAuth } from '../../context/AuthContext';
import { roughSpan } from '../../lib/duration';
import { useIsPhone } from '../../lib/useMediaQuery';
import { SelectBox } from '../admin/labels/labelParts';
import { RoundIcon } from '../workPage/RecordDetail';
import { WORK_KIND } from '../workPage/workKinds';
import { PhotoReviewContext } from '../checklist/instance/photoReviewContext';
import { useTaskQuery } from '../tasks/hook';
import { PhoneAvatar } from '../tasks/phone/PhoneAvatar';
import { PhoneDecision, PhoneListRow } from '../tasks/phone/PhoneListRow';
import { phoneStatusOf, type PhoneStatus } from '../tasks/phone/phoneTaskDisplay';
import { TaskDetail } from '../tasks/TaskDetail';
import { PRIORITY_MAP, taskCode } from '../tasks/taskDisplay';
import { TaskNewsChip } from '../tasks/TaskNewsChip';
import { runsDelegations } from '../tasks/taskPermissions';
import { personName, phoneTicketStatus } from '../tickets/phone/phoneTicketDisplay';
import { PRIORITY_CONFIG, ticketCode } from '../tickets/ticketDisplay';
import { TicketDetail } from '../tickets/TicketDetail';
import { TicketForm } from '../tickets/TicketForm';
import { ChecklistCompletionPreview } from './ChecklistCompletionPreview';
import { summarizeChecklists, type PreviewChecklist } from './checklistSummary';
import { previewCorrectionItems, type SendBackPayload } from './correctionItems';
import type { ChecklistCorrection } from './decisionRequests';
import { PhotoThumbs, type ThumbFile } from './PhotoThumbs';
import { ROW_LINK } from './rowParts';
import { SendBackWork } from './SendBackWork';
import { useReviewDraft } from './useReviewDraft';
import { formatWaiting } from './verificationModel';
import { CARD_CLASS } from '@/components/card';

const HOUR_MS = 3_600_000;
const MAX_THUMBS = 4;

const waitTone = (hours: number): WorkPillTone => (hours >= 24 ? 'urgent' : hours >= 12 ? 'warning' : 'neutral');

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

export type FinishedWork = { id: string; title: string; since: number } & ({ kind: 'ticket'; ticket: Ticket } | { kind: 'task'; task: Task });

interface Attached {
  id: string;
  url: string;
  mimeType: string;
  originalFilename: string | null;
}

const toFiles = (list: readonly Attached[]) =>
  [...new Map(list.map((a) => [a.id, { id: a.id, url: a.url, mimeType: a.mimeType, name: a.originalFilename }])).values()];

const latestOf = <T extends { createdAt: string }>(updates: readonly T[]): T | undefined =>
  [...updates].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

interface WorkFacts {
  code: string;
  worker?: { firstName: string; lastName?: string | null } | null;
  status: PhoneStatus;
  priority: ComponentProps<typeof PriorityChip>['meta'];
  /** Heads who still have to approve, where several departments share the work. */
  headsLeft: number;
  checklists?: PreviewChecklist[];
  summary?: { total: number; done: number; missingPhotos: number };
  loading: boolean;
  note?: string;
  files: ThumbFile[];
  from?: string | null;
  dueDate: string | null;
  path: string;
  fullTask?: Task;
}

/** What a card says about either kind. A ticket comes whole, a delegation loads the rest of itself when it is looked at. */
const useFacts = (work: FinishedWork, load: boolean): WorkFacts => {
  const { data: fullTask, isPending } = useTaskQuery(work.id, work.kind === 'task' && load);
  if (work.kind === 'ticket') {
    const { ticket } = work;
    const sent = latestOf(ticket.statusUpdates.filter((u) => u.toStatus === 'PENDING_APPROVAL'));
    return {
      code: ticketCode(ticket.id), worker: ticket.assignee, status: phoneTicketStatus(ticket), priority: PRIORITY_CONFIG[ticket.priority], headsLeft: 1,
      checklists: ticket.checklists, summary: summarizeChecklists(ticket.checklists), loading: false,
      note: sent?.remark?.trim(), files: toFiles([...(sent?.photos ?? []), ...ticket.attachments]),
      from: ticket.raisedBy && `Sent by ${personName(ticket.raisedBy)}`, dueDate: null, path: `/tickets?open=${ticket.id}`,
    };
  }
  const { task } = work;
  return {
    code: taskCode(task.id), worker: task.assigneePerson, status: phoneStatusOf(task), priority: PRIORITY_MAP[task.priority],
    headsLeft: (task.departmentApprovals ?? []).filter((a) => a.completion === 'pending').length,
    checklists: fullTask?.checklists, summary: fullTask ? summarizeChecklists(fullTask.checklists) : task.checklistSummary, loading: isPending,
    note: latestOf((fullTask?.statusUpdates ?? []).filter((u) => u.toStatus === 'pending_approval'))?.remark?.trim(), files: toFiles((fullTask ?? task).attachments ?? []),
    from: null, dueDate: task.dueDate, path: `/tasks?open=${task.id}`, fullTask,
  };
};

interface FinishedWorkRowProps {
  work: FinishedWork;
  now: number;
  departmentName: string | null;
  /** Lets a wide card be ticked, to approve several at once. */
  select?: { on: boolean; onToggle: (id: string) => void };
  onApprove: (id: string, title: string) => void;
  onSendBack: (id: string, title: string, note: string, correction?: ChecklistCorrection) => void;
}

/** A ticket or delegation the team finished, for its head to approve: a row on a phone, a card on wider screens. */
export const FinishedWorkRow = memo(function FinishedWorkRow({ work, now, departmentName, select, onApprove, onSendBack }: FinishedWorkRowProps) {
  const isPhone = useIsPhone();
  const decidesAll = runsDelegations(useAuth().user);
  const [expanded, setExpanded] = useState(false);
  const [warmed, setWarmed] = useState(false);
  const [showing, setShowing] = useState<'details' | 'raise' | null>(null);
  const { code, worker, status, priority, headsLeft, checklists, summary, loading, note, files, from, dueDate, path, fullTask } = useFacts(work, expanded || warmed);
  const draft = useReviewDraft(work.id);

  const { id, title, since } = work;
  const kind = work.kind === 'task' ? 'delegation' : 'ticket';
  const person = personName(worker);
  const hours = (now - since) / HOUR_MS;
  /** Known only from the summary: without one the button stays, since there may be a checklist. */
  const hasChecklist = summary?.total !== 0;
  const corrections = useMemo(() => previewCorrectionItems((checklists ?? []).flatMap((c) => c.items)), [checklists]);

  const warm = () => setWarmed(true);
  const close = () => setShowing(null);
  const approve = () => onApprove(id, title);
  const startSendBack = () => { warm(); draft.setSending(true); };
  const sendBack = ({ itemIds, note: text, photoOnlyItemIds = [] }: SendBackPayload) =>
    onSendBack(id, title, text.trim(), { correctionItemIds: itemIds.filter((item) => !photoOnlyItemIds.includes(item)), photoOnlyItemIds });

  const popups = (
    <>
      {/* The checklist to tick comes with the full delegation, so wait for it where there is one. */}
      {!(hasChecklist && loading) && <SendBackWork items={corrections} person={person ?? 'the team'} draft={draft} onSend={sendBack} />}
      {showing === 'details' && (work.kind === 'ticket' ? <TicketDetail ticket={work.ticket} onClose={close} /> : <TaskDetail task={fullTask ?? work.task} onClose={close} />)}
      {showing === 'raise' && (
        <TicketForm
          onClose={close}
          prefill={{ title: `Follow up: ${title}`.slice(0, 190), description: `About "${title}". Original: ${window.location.origin}${path}` }}
        />
      )}
    </>
  );

  if (isPhone) {
    return (
      <>
        <PhoneListRow
          id={id}
          title={title}
          avatar={<PhoneAvatar name={person} status={status} />}
          onOpen={() => setShowing('details')}
          buttons={<PhoneDecision title={title} backLabel="Send back" onBack={startSendBack} onApprove={approve} />}
        >
          <span className="break-words">
            {person && `${person} · `}<span className={cn('tabular-nums', hours >= 24 && 'font-semibold text-alert dark:text-danger')}>Finished {roughSpan(now - since)} ago</span>
          </span>
        </PhoneListRow>
        {popups}
      </>
    );
  }

  const meta = [worker && `Done by ${worker.firstName}`, from, departmentName, dueDate && `Due ${shortDate(dueDate)}`].filter(Boolean).join(' • ');
  return (
    <article
      onPointerEnter={warm}
      onFocus={warm}
      className={cn(CARD_CLASS, 'relative flex flex-col gap-3 border p-4 transition-colors duration-200 ease-out', select ? 'border-transparent' : 'border-transparent pointer-fine:hover:border-primary-500/40', select?.on && 'border-primary-600 dark:border-primary-300')}
    >
      {select && (
        <button type="button" role="checkbox" aria-checked={select.on} aria-label={`Pick ${title}`} onClick={() => select.onToggle(id)} className="absolute top-1 left-1 z-10 flex size-11 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40">
          <SelectBox selected={select.on} />
        </button>
      )}
      <button
        type="button"
        onClick={() => setShowing('details')}
        className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
      >
        <span className={cn('flex min-w-0 items-center justify-between gap-2', select && 'pl-7')}>
          <span className={WORK_CODE_CLASS}>{code}</span>
          <WorkPill label={`Done ${formatWaiting(since, now)} ago`} tone={waitTone(hours)} />
        </span>
        <span className="flex min-w-0 items-center gap-3">
          {select && <RoundIcon icon={WORK_KIND[kind].icon} tone={WORK_KIND[kind].tone} />}
          <span className="flex min-w-0 flex-col gap-2">
            <span className={WORK_CARD_TITLE_CLASS}>{title}</span>
            {meta && <span className={WORK_META_CLASS} title={meta}>{meta}</span>}
          </span>
        </span>
      </button>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {work.kind === 'task' && <TaskNewsChip task={work.task} />}
        <PriorityChip meta={priority} />
        {summary && summary.total > 0 && (
          <WorkPill
            label={`Checklist ${summary.done}/${summary.total}${summary.missingPhotos > 0 ? `, ${summary.missingPhotos} photo${summary.missingPhotos === 1 ? '' : 's'} missing` : ''}`}
            tone={summary.done === summary.total && summary.missingPhotos === 0 ? 'success' : 'danger'}
          />
        )}
        {files.length > 0 && <WorkPill label={`${files.length} ${files.length === 1 ? 'file' : 'files'}`} tone="muted" />}
      </div>

      {note && <p className="line-clamp-3 border-l-2 border-border pl-3 text-sm leading-relaxed break-words whitespace-pre-wrap text-text-secondary">{note}</p>}
      {files.length > 0 && <PhotoThumbs files={files} label="Attachment" max={MAX_THUMBS} />}

      {hasChecklist && (
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)} className={ROW_LINK}>
          <ChevronDown size={16} aria-hidden className={cn('transition-transform duration-150', expanded && 'rotate-180')} />
          {expanded ? 'Hide checklist' : 'Check the checklist'}
        </button>
      )}
      <SmoothShow show={expanded} className="-mt-3">
        <div className="pt-3">
          <div className="border-t border-border/50 pt-3">
            <PhotoReviewContext.Provider value={{ kind: work.kind, ownerId: id }}>
              <ChecklistCompletionPreview checklists={checklists} isLoading={loading} onFlagItem={(item) => { warm(); draft.startPickFor(id, item.id); }} />
            </PhotoReviewContext.Provider>
          </div>
        </div>
      </SmoothShow>

      <div role="group" aria-label={`Actions for ${title}`} className="mt-auto flex items-center gap-2 border-t border-border/50 pt-3">
        <MoreButton
          title={title}
          items={[
            { label: 'Open details', icon: PanelRightOpen, onClick: () => setShowing('details') },
            { label: 'Raise a ticket about it', icon: TicketPlus, onClick: () => setShowing('raise') },
          ]}
        />
        <DecisionButtons className="flex-1" onSendBack={startSendBack} onApprove={approve} approveHint={headsLeft > 1 && !decidesAll ? 'Approve for my team' : undefined} />
      </div>
      {popups}
    </article>
  );
});
