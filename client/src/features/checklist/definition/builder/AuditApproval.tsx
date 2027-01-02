import { Camera, ClipboardCheck, FileCheck, ShieldCheck, Undo2 } from 'lucide-react';
import { ChecklistReviewersField } from '../form/ChecklistReviewersField';
import { BuilderReveal, BuilderSection } from './BuilderSection';
import { STEPS } from './builderModel';
import { HiddenPeopleNotice } from './HiddenPeopleNotice';
import { SummaryLine } from './SummaryList';
import { peopleCount, splitByVisible } from './useStorePeople';

interface AuditApprovalProps {
  storeIds: string[];
  /** Only a team check can find something missing on a person, so without one nothing waits for approval. */
  hasTeamCheck: boolean;
  reviewerIds: string[];
  onReviewerIdsChange: (ids: string[]) => void;
  activePersonIds: ReadonlySet<string> | null;
}

const TONE = STEPS[3].tone;

/** The approval step of an audit, which finishes on its marks unless something is missing. */
export const AuditApproval = ({ storeIds, hasTeamCheck, reviewerIds, onReviewerIdsChange, activePersonIds }: AuditApprovalProps) => {
  const { shown: active, hidden: inactive } = splitByVisible(reviewerIds, activePersonIds);
  return (
    <div className="flex flex-col gap-4">
      <BuilderReveal show={hasTeamCheck && inactive.length > 0}>
        <HiddenPeopleNotice
          message={`${peopleCount(inactive.length)} ${inactive.length === 1 ? 'is' : 'are'} no longer active and can’t approve.`}
          onRemove={() => onReviewerIdsChange(active)}
        />
      </BuilderReveal>
      {hasTeamCheck && (
        <BuilderSection title="Who approves it" icon={ShieldCheck} tone={TONE}>
          <p className="text-sm text-text-secondary">
            {active.length > 0
              ? 'When something is missing on anyone, it goes straight to the people below. A PC or Admin can approve it too.'
              : 'Pick the people who approve it when something is missing on anyone, such as HR. If you pick nobody, it goes to the department head, or to PC if there is no head.'}
          </p>
          <ChecklistReviewersField storeIds={storeIds} selected={reviewerIds} onChange={onReviewerIdsChange} />
        </BuilderSection>
      )}
      <BuilderSection title={hasTeamCheck ? 'Good to know' : 'No approval needed'} icon={ClipboardCheck} tone={TONE}>
        <ul className="flex flex-col gap-3">
          <SummaryLine icon={ClipboardCheck}>An audit finishes when it is sent in, and its marks are final{hasTeamCheck ? ', unless something is missing on someone' : ''}.</SummaryLine>
          {hasTeamCheck && <SummaryLine icon={FileCheck}>If someone can’t wear part of the uniform, a prescription can be added. Once it is approved, that person loses no marks.</SummaryLine>}
          <SummaryLine icon={Camera}>Photos can be added after the answer, but it can’t be sent in until every required photo is there.</SummaryLine>
          <SummaryLine icon={Undo2}>Whoever sent it in can change answers for 30 minutes.</SummaryLine>
        </ul>
      </BuilderSection>
    </div>
  );
};
