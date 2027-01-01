import { memo, useMemo, useState } from 'react';
import { ChevronDown, PanelRightOpen, TicketPlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Task } from '../../api/task';
import { PriorityChip, SmoothShow } from '../../components';
import { DecisionButtons, MoreButton } from '../../components/detailActions';
import { WORK_CARD_TITLE_CLASS, WORK_CODE_CLASS, WORK_META_CLASS, WorkPill, type WorkPillTone } from '../../components/workCard';
import { roughSpan } from '../../lib/duration';
import { useIsPhone } from '../../lib/useMediaQuery';
import { PhotoReviewContext } from '../checklist/instance/photoReviewContext';
import { useTaskQuery } from '../tasks/hook';
import { PhoneAvatar } from '../tasks/phone/PhoneAvatar';
import { PhoneDecision, PhoneListRow } from '../tasks/phone/PhoneListRow';
import { phoneStatusOf } from '../tasks/phone/phoneTaskDisplay';
import { TaskDetail } from '../tasks/TaskDetail';
import { PRIORITY_MAP, taskCode } from '../tasks/taskDisplay';
import { TaskNewsChip } from '../tasks/TaskNewsChip';
import { personName } from '../tickets/phone/phoneTicketDisplay';
import { TicketForm } from '../tickets/TicketForm';
import { ChecklistCompletionPreview } from './ChecklistCompletionPreview';
import { summarizeChecklists } from './checklistSummary';
import { previewCorrectionItems, type SendBackPayload } from './correctionItems';
import type { ChecklistCorrection } from './decisionRequests';
import { PhotoThumbs } from './PhotoThumbs';
import { ROW_LINK } from './rowParts';
import { SendBackWork } from './SendBackWork';
import { useReviewDraft } from './useReviewDraft';
import { formatWaiting } from './verificationModel';
import { taskWaitingSince } from './waitingSince';

const HOUR_MS = 3_600_000;
const MAX_THUMBS = 4;

const waitTone = (hours: number): WorkPillTone => (hours >= 24 ? 'urgent' : hours >= 12 ? 'warning' : 'neutral');

const shortDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

interface FinishedTaskRowProps {
  task: Task;
  now: number;
  departmentName: string | null;
  onApprove: (id: string, title: string) => void;
  onSendBack: (id: string, title: string, note: string, correction?: ChecklistCorrection) => void;
}

/** A delegation the team finished, for its head to approve: a row on a phone, a card on wider screens. */
export const FinishedTaskRow = memo(function FinishedTaskRow({ task, now, departmentName, onApprove, onSendBack }: FinishedTaskRowProps) {
  const isPhone = useIsPhone();
  const [expanded, setExpanded] = useState(false);
  const [warmed, setWarmed] = useState(false);
  const [showing, setShowing] = useState<'details' | 'raise' | null>(null);
  const { data: fullTask, isPending } = useTaskQuery(task.id, expanded || warmed);
  const draft = useReviewDraft(task.id);

  const { id, title } = task;
  const person = personName(task.assigneePerson);
  const since = taskWaitingSince(task);
  const hours = (now - since) / HOUR_MS;
  const summary = fullTask ? summarizeChecklists(fullTask.checklists) : task.checklistSummary;
  /** Known only from the summary: without one the button stays, since there may be a checklist. */
  const hasChecklist = summary?.total !== 0;
  const corrections = useMemo(() => previewCorrectionItems((fullTask?.checklists ?? []).flatMap((c) => c.items)), [fullTask?.checklists]);
  const headsLeft = (task.departmentApprovals ?? []).filter((a) => a.completion === 'pending').length;
  const note = (fullTask?.statusUpdates ?? []).filter((u) => u.toStatus === 'pending_approval').sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]?.remark?.trim();
  const files = ((fullTask ?? task).attachments ?? []).map((a) => ({ id: a.id, url: a.url, mimeType: a.mimeType, name: a.originalFilename }));

  const warm = () => setWarmed(true);
  const close = () => setShowing(null);
  const approve = () => onApprove(id, title);
  const startSendBack = () => { warm(); draft.setSending(true); };
  const sendBack = ({ itemIds, note: text, photoOnlyItemIds = [] }: SendBackPayload) =>
    onSendBack(id, title, text.trim(), { correctionItemIds: itemIds.filter((item) => !photoOnlyItemIds.includes(item)), photoOnlyItemIds });

  const popups = (
    <>
      {/* The checklist to tick comes with the full delegation, so wait for it where there is one. */}
      {!(hasChecklist && isPending) && <SendBackWork items={corrections} person={person ?? 'the team'} draft={draft} onSend={sendBack} />}
      {showing === 'details' && <TaskDetail task={fullTask ?? task} onClose={close} />}
      {showing === 'raise' && (
        <TicketForm
          onClose={close}
          prefill={{ title: `Follow up: ${title}`.slice(0, 190), description: `About "${title}". Original: ${window.location.origin}/tasks?open=${id}` }}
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
          avatar={<PhoneAvatar name={person} status={phoneStatusOf(task)} />}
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

  const meta = [task.assigneePerson && `Done by ${task.assigneePerson.firstName}`, departmentName, task.dueDate && `Due ${shortDate(task.dueDate)}`].filter(Boolean).join(' • ');
  return (
    <article
      onPointerEnter={warm}
      onFocus={warm}
      className="relative flex flex-col gap-3 rounded-2xl border border-border/60 bg-surface p-4 transition-colors duration-200 ease-out pointer-fine:hover:border-primary-500/40"
    >
      <button
        type="button"
        onClick={() => setShowing('details')}
        className="flex min-w-0 cursor-pointer flex-col gap-2 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-primary-500/40"
      >
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className={WORK_CODE_CLASS}>{taskCode(id)}</span>
          <WorkPill label={`Done ${formatWaiting(since, now)} ago`} tone={waitTone(hours)} />
        </span>
        <span className={WORK_CARD_TITLE_CLASS}>{title}</span>
        {meta && <span className={WORK_META_CLASS} title={meta}>{meta}</span>}
      </button>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <TaskNewsChip task={task} />
        <PriorityChip meta={PRIORITY_MAP[task.priority]} />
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
            <PhotoReviewContext.Provider value={{ kind: 'task', ownerId: id }}>
              <ChecklistCompletionPreview checklists={fullTask?.checklists} isLoading={isPending} onFlagItem={(item) => { warm(); draft.startPickFor(id, item.id); }} />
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
        <DecisionButtons className="flex-1" onSendBack={startSendBack} onApprove={approve} approveHint={headsLeft > 1 ? 'Approve for my team' : 'Approve, send to PC'} />
      </div>
      {popups}
    </article>
  );
});
