import { useState } from 'react';
import { PanelRightOpen, TicketPlus } from 'lucide-react';
import { Button } from '../../../components';
import { MoreButton } from '../../../components/detailActions';
import { PhotoReviewContext } from '../../checklist/instance/photoReviewContext';
import { PhoneFact } from '../../tasks/phone/PhoneFact';
import { useTaskQuery } from '../../tasks/hook';
import { PRIORITY_MAP } from '../../tasks/taskDisplay';
import { TaskDetail } from '../../tasks/TaskDetail';
import { PRIORITY_CONFIG } from '../../tickets/ticketDisplay';
import { TicketDetail } from '../../tickets/TicketDetail';
import { TicketForm } from '../../tickets/TicketForm';
import { RecordDetail, RecordFacts, RecordSection, RoundIcon } from '../../workPage/RecordDetail';
import { WORK_KIND } from '../../workPage/workKinds';
import { ChecklistCompletionPreview } from '../ChecklistCompletionPreview';
import type { PreviewChecklist } from '../checklistSummary';
import { previewCorrectionItems, type SendBackPayload } from '../correctionItems';
import { PhotoThumbs, type ThumbFile } from '../PhotoThumbs';
import { SendBackWork } from '../SendBackWork';
import { useReviewDraft } from '../useReviewDraft';
import type { WorkNames, WorkOf } from './queueWork';
import { doneDay } from './WorkRow';

type HandIn = WorkOf<'ticket'> | WorkOf<'delegation'>;

interface HandInDetailProps {
  work: HandIn;
  names: WorkNames;
  now: number;
  /** Bumped to start a send-back from the keyboard. */
  sendBackRequest?: number;
  onApprove: () => void;
  onSendBack: (payload: SendBackPayload) => void;
  onLeave: () => void;
}

interface Attached {
  id: string;
  url: string;
  mimeType: string;
  originalFilename: string | null;
}

interface Update {
  toStatus: string;
  createdAt: string;
  remark?: string | null;
  photos?: Attached[];
}

const latestOf = (updates: readonly Update[], status: string): Update | undefined =>
  updates.filter((u) => u.toStatus === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];

const filesOf = (...lists: (readonly Attached[] | undefined)[]): ThumbFile[] => {
  const byId = new Map(lists.flatMap((list) => list ?? []).map((file) => [file.id, file]));
  return [...byId.values()].map(({ id, url, mimeType, originalFilename }) => ({ id, url, mimeType, name: originalFilename }));
};

const flatItems = (checklists: readonly PreviewChecklist[] | undefined) => (checklists ?? []).flatMap((c) => c.items);

/** The same facts for both kinds. A delegation loads the rest of itself when it is opened. */
const useHandIn = (work: HandIn) => {
  const task = work.kind === 'delegation' ? work.task : undefined;
  const { data: fullTask, isPending } = useTaskQuery(task?.id ?? '', !!task);
  if (work.kind === 'ticket') {
    const { ticket } = work;
    const sent = latestOf(ticket.statusUpdates, 'PENDING_APPROVAL');
    return {
      raisedBy: ticket.userId, priority: PRIORITY_CONFIG[ticket.priority].label, headApproved: !!ticket.hodApprovedAt, checklists: ticket.checklists, loading: false,
      note: sent?.remark?.trim(), files: filesOf(sent?.photos, ticket.attachments),
    };
  }
  const full = fullTask ?? work.task;
  const sent = latestOf(full.statusUpdates ?? [], 'pending_approval');
  return {
    raisedBy: full.userId, priority: PRIORITY_MAP[full.priority].label, headApproved: !!full.hodApprovedAt, checklists: fullTask?.checklists, loading: isPending,
    note: sent?.remark?.trim(), files: filesOf(sent?.photos, full.attachments),
  };
};

/** A finished ticket or delegation to check: what was done, with its photos and checklist, then Send back or Approve. */
export const HandInDetail = ({ work, names, now, sendBackRequest = 0, onApprove, onSendBack, onLeave }: HandInDetailProps) => {
  const { raisedBy, priority, headApproved, checklists, loading, note, files } = useHandIn(work);
  const draft = useReviewDraft(work.id);
  const [showing, setShowing] = useState<'details' | 'raise' | null>(null);
  const [seenRequest, setSeenRequest] = useState(sendBackRequest);
  if (seenRequest !== sendBackRequest) {
    setSeenRequest(sendBackRequest);
    draft.setSending(true);
  }
  const close = () => setShowing(null);
  const { icon, tone } = WORK_KIND[work.kind];
  const items = flatItems(checklists);
  const more = [
    { label: 'Open details', icon: PanelRightOpen, onClick: () => setShowing('details') },
    { label: 'Raise a ticket about it', icon: TicketPlus, onClick: () => setShowing('raise') },
  ];

  return (
    <>
      <RecordDetail
        title={work.kind === 'ticket' ? 'Ticket' : 'Delegation'}
        description={work.title}
        onLeave={onLeave}
        action={<MoreButton title={work.title} items={more} />}
        footer={(
          <>
            <Button size="lg" variant="outline" className="min-w-0 flex-1 font-display" onClick={() => draft.setSending(true)}>Send back</Button>
            <Button size="lg" variant="success" className="min-w-0 flex-1 font-display" onClick={onApprove}>Approve</Button>
          </>
        )}
      >
        <div className="flex items-center gap-3 bg-surface py-3 pr-12 pl-4">
          <RoundIcon icon={icon} tone={tone} />
          <div className="flex min-w-0 flex-1 flex-col">
            <h2 className="text-base font-display font-semibold break-words text-text">{work.title}</h2>
            <p className="t-meta text-text-muted">{work.person} · done {doneDay(work.since, now)}</p>
          </div>
        </div>
        <RecordFacts>
          <PhoneFact label="Sent by">{names.person(raisedBy) ?? 'Someone'}</PhoneFact>
          <PhoneFact label="Team">{work.team}</PhoneFact>
          <PhoneFact label="Priority">{priority}</PhoneFact>
          {headApproved && <PhoneFact label="Team head">Approved</PhoneFact>}
        </RecordFacts>
        {(note || files.length > 0) && (
          <RecordSection title={`From ${work.person.split(' ')[0]}`}>
            {note && <p className="text-sm break-words whitespace-pre-wrap text-text">{note}</p>}
            {files.length > 0 && <PhotoThumbs files={files} label="Attachment" />}
          </RecordSection>
        )}
        {(loading || items.length > 0) && (
          <RecordSection title="Checklist">
            <PhotoReviewContext.Provider value={{ kind: work.kind === 'ticket' ? 'ticket' : 'task', ownerId: work.id }}>
              <ChecklistCompletionPreview checklists={checklists} isLoading={loading} onFlagItem={(item) => draft.startPickFor(work.id, item.id)} />
            </PhotoReviewContext.Provider>
          </RecordSection>
        )}
      </RecordDetail>

      <SendBackWork items={previewCorrectionItems(items)} person={work.person} draft={draft} onSend={onSendBack} />
      {showing === 'details' && (work.kind === 'ticket' ? <TicketDetail ticket={work.ticket} onClose={close} /> : <TaskDetail task={work.task} onClose={close} />)}
      {showing === 'raise' && (
        <TicketForm
          onClose={close}
          prefill={{
            title: `Follow up: ${work.title}`.slice(0, 190),
            description: `About "${work.title}". Original: ${window.location.origin}/${work.kind === 'ticket' ? 'tickets' : 'tasks'}?open=${work.id}`,
          }}
        />
      )}
    </>
  );
};
