import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ExternalLink, MessageSquarePlus } from 'lucide-react';
import { Button } from '../../../components';
import { momentText } from '../../../lib/dayText';
import { MoreButton } from '../../../components/detailActions';
import { StandInNote } from '../../checklist/instance/StandInNote';
import { filledByText } from '../../checklist/standIn';
import { PhoneAvatar } from '../../tasks/phone/PhoneAvatar';
import { RecordDetail, RecordSection, useDetailBeside } from '../../workPage/RecordDetail';
import { ApprovalRemarksDialog } from '../ApprovalRemarksDialog';
import { CorrectionDialog } from '../CorrectionDialog';
import { DecidedFooter } from '../DecidedFooter';
import { pickDefaults, runCorrectionItems, type SendBackPayload } from '../correctionItems';
import type { ItemRemark } from '../decisionRequests';
import { useReviewDraft } from '../useReviewDraft';
import type { ChecklistRow } from '../verificationModel';
import { AnswerList } from './AnswerList';
import { sentText } from './RunRow';
import { RUN_STATUS, type RunStatus } from './runStatus';
import { ScoreText } from './ScoreText';

export interface RunDecision {
  onApprove: (row: ChecklistRow, remarks?: ItemRemark[]) => void;
  onSendBack: (row: ChecklistRow, payload: SendBackPayload) => void;
}

interface RunDetailProps {
  row: ChecklistRow;
  status?: RunStatus;
  now: number;
  /** Left out when there is nothing for this person to decide. */
  decision?: RunDecision;
  /** Bumped to start a send-back from the keyboard. */
  sendBackRequest?: number;
  onLeave: () => void;
}

/** One sent-in checklist to check: its answers, problems first, with Send back and Approve. */
export const RunDetail = ({ row, status = 'waiting', now, decision, sendBackRequest = 0, onLeave }: RunDetailProps) => {
  const { instance } = row;
  const navigate = useNavigate();
  const beside = useDetailBeside();
  const draft = useReviewDraft(row.id);
  const [remarking, setRemarking] = useState(false);
  const person = filledByText(instance, row.assigneeNames);
  const sent = sentText(row, now);
  const corrections = runCorrectionItems(instance.items);

  const startSendBack = () => draft.startWith(corrections.filter((item) => item.problems.length > 0).map((item) => [item.id, pickDefaults(item)]));
  const [seenRequest, setSeenRequest] = useState(sendBackRequest);
  if (seenRequest !== sendBackRequest) {
    setSeenRequest(sendBackRequest);
    if (decision) startSendBack();
  }

  const openPage = () => void navigate(`/checklists/${row.id}`, { viewTransition: true });
  const more = [
    ...(decision ? [{ label: 'Approve with remarks', icon: MessageSquarePlus, onClick: () => setRemarking(true) }] : []),
    { label: 'Open the full checklist', icon: ExternalLink, onClick: openPage },
  ];

  const head = (
    <div className="flex items-center gap-3">
      <PhoneAvatar name={instance.submittedByName ?? row.assigneeNames[0]} status={RUN_STATUS[status]} />
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="text-base font-display font-semibold break-words text-text">{beside ? instance.title : person}</h2>
        <p className="t-meta text-text-muted">{[beside && person, sent].filter(Boolean).join(' · ')}</p>
        <StandInNote instance={instance} />
      </div>
      <ScoreText score={row.risk.compliance} />
      {beside && <MoreButton title={instance.title} items={more} />}
    </div>
  );

  return (
    <>
      <RecordDetail
        title={instance.title}
        description={`${person}, ${sent}`}
        onLeave={onLeave}
        action={beside ? undefined : <MoreButton title={instance.title} items={more} />}
        footer={decision ? (
          <>
            <Button size="lg" variant="outline" className="min-w-0 flex-1 font-display" onClick={startSendBack}>Send back</Button>
            <Button size="lg" variant="success" className="min-w-0 flex-1 font-display" onClick={() => decision.onApprove(row)}>Approve</Button>
          </>
        ) : <DecidedFooter instance={instance} onReopened={onLeave} />}
      >
        <AnswerList items={instance.items} head={head} />
        {instance.hodApprovedAt && (
          <RecordSection title="Approved by the team head">
            <p className="text-sm text-text-muted">{[row.headName, momentText(new Date(instance.hodApprovedAt), now)].filter(Boolean).join(', ')}</p>
          </RecordSection>
        )}
      </RecordDetail>
      {decision && (
        <>
          <CorrectionDialog items={corrections} assigneeNames={row.assigneeNames} draft={draft} onSend={(payload) => decision.onSendBack(row, payload)} />
          <ApprovalRemarksDialog
            open={remarking}
            title={instance.title}
            items={instance.items}
            approveLabel="Approve"
            onClose={() => setRemarking(false)}
            onConfirm={(remarks) => { setRemarking(false); decision.onApprove(row, remarks); }}
          />
        </>
      )}
    </>
  );
};
